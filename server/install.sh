#!/usr/bin/env bash
# Groove sync server installer.
# Run this on your server (Ubuntu or Oracle Linux, Intel/AMD or ARM):
#   curl -fsSL https://raw.githubusercontent.com/alonshpo/spovi/main/server/install.sh | sudo bash
# Running it again updates the server and keeps your library and sync code.
set -euo pipefail

RAW="https://raw.githubusercontent.com/alonshpo/spovi/main"
APP=/opt/groove
DATA=/var/lib/groove
CONF=/etc/groove

[ "$(id -u)" = 0 ] || { echo "Please run with sudo."; exit 1; }
command -v curl >/dev/null || { echo "curl is needed."; exit 1; }

case "$(uname -m)" in
  x86_64) NODE_ARCH=x64; CADDY_ARCH=amd64 ;;
  aarch64|arm64) NODE_ARCH=arm64; CADDY_ARCH=arm64 ;;
  *) echo "Unsupported CPU: $(uname -m)"; exit 1 ;;
esac

echo "==> Making sure the server has enough memory (adding swap)"
if [ "$(swapon --show --noheadings 2>/dev/null | wc -l)" = 0 ]; then
  if [ ! -f /swapfile ]; then
    fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Setting up folders and user"
mkdir -p "$APP" "$DATA" "$CONF"
id groove >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin groove

echo "==> Installing Node.js"
NODE_TAR=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | awk '{print $2}' | grep "linux-${NODE_ARCH}.tar.gz$" | head -1)
rm -rf "$APP/node" && mkdir -p "$APP/node"
curl -fsSL "https://nodejs.org/dist/latest-v22.x/$NODE_TAR" | tar -xz -C "$APP/node" --strip-components=1

echo "==> Installing Caddy (for HTTPS)"
curl -fsSL "https://caddyserver.com/api/download?os=linux&arch=${CADDY_ARCH}" -o /usr/local/bin/caddy.new
chmod +x /usr/local/bin/caddy.new && mv /usr/local/bin/caddy.new /usr/local/bin/caddy

echo "==> Downloading the Groove sync server"
curl -fsSL "$RAW/server/server.js" -o "$APP/server.js"
curl -fsSL "$RAW/app/src/main/assets/merge.js" -o "$APP/merge.js"

if [ ! -s "$DATA/token" ]; then
  head -c 64 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24 > "$DATA/token"
fi
mkdir -p "$DATA/caddy"
chown -R groove:groove "$DATA"
chmod 600 "$DATA/token"

IP=$(curl -fsS -4 https://api.ipify.org || curl -fsS -4 https://ifconfig.me)
DOMAIN="${IP//./-}.sslip.io"
cat > "$CONF/Caddyfile" <<EOF2
$DOMAIN {
	reverse_proxy 127.0.0.1:8787
}
EOF2

echo "==> Creating services"
cat > /etc/systemd/system/groove-sync.service <<EOF2
[Unit]
Description=Groove sync server
After=network.target

[Service]
User=groove
Environment=GROOVE_DATA=$DATA
ExecStart=$APP/node/bin/node --max-old-space-size=96 $APP/server.js
Restart=always
RestartSec=3
MemoryMax=150M

[Install]
WantedBy=multi-user.target
EOF2

cat > /etc/systemd/system/groove-caddy.service <<EOF2
[Unit]
Description=Groove HTTPS (Caddy)
After=network-online.target
Wants=network-online.target

[Service]
User=groove
Environment=HOME=$DATA XDG_DATA_HOME=$DATA/caddy XDG_CONFIG_HOME=$DATA/caddy
AmbientCapabilities=CAP_NET_BIND_SERVICE
ExecStart=/usr/local/bin/caddy run --config $CONF/Caddyfile --adapter caddyfile
Restart=always
RestartSec=5
MemoryMax=200M

[Install]
WantedBy=multi-user.target
EOF2

echo "==> Opening ports 80 and 443 on this server's firewall"
if command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then
  firewall-cmd --permanent --add-service=http --add-service=https >/dev/null
  firewall-cmd --reload >/dev/null
elif command -v iptables >/dev/null; then
  for p in 80 443; do
    iptables -C INPUT -p tcp --dport $p -j ACCEPT 2>/dev/null || iptables -I INPUT 1 -p tcp --dport $p -j ACCEPT
  done
  if command -v netfilter-persistent >/dev/null; then netfilter-persistent save >/dev/null 2>&1 || true
  elif [ -d /etc/iptables ]; then iptables-save > /etc/iptables/rules.v4; fi
fi

systemctl daemon-reload
systemctl enable groove-sync groove-caddy >/dev/null 2>&1
systemctl restart groove-sync groove-caddy

echo "==> Checking that it's reachable (can take up to a minute while HTTPS is set up)"
OK=no
for i in $(seq 1 20); do
  if curl -fsS --max-time 5 "https://$DOMAIN/health" >/dev/null 2>&1; then OK=yes; break; fi
  sleep 3
done

TOKEN=$(cat "$DATA/token")
echo
echo "=================================================="
if [ "$OK" = yes ]; then
  echo " Groove sync server is running."
else
  echo " The server is installed, but it can't be reached from the internet yet."
  echo " In Oracle Cloud, open ports 80 and 443 (see the instructions in Groove's README),"
  echo " then run this command again."
fi
echo
echo " Server address:  https://$DOMAIN"
echo " Sync code:       $TOKEN"
echo
echo " Enter both in Groove: Settings -> Sync between devices."
echo "=================================================="
