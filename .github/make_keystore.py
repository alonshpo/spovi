"""Builds the app's signing keystore from a short secret (64 hex characters).

The certificate is public and lives in this folder; only the private key is secret.
"""
import os, sys
from cryptography import x509
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import BestAvailableEncryption, Encoding, PublicFormat, pkcs12

seed = "".join(c for c in os.environ["SEED"] if c in "0123456789abcdefABCDEF")
print(f"Key length: {len(seed)} characters (expected 64)")
if len(seed) != 64:
    sys.exit("::error::The KEYSTORE_B64 secret should be exactly 64 characters. Re-paste it.")
key = ec.derive_private_key(int(seed, 16), ec.SECP256R1())
here = os.path.dirname(os.path.abspath(__file__))
cert = x509.load_pem_x509_certificate(open(os.path.join(here, "groove-cert.pem"), "rb").read())
pub = lambda k: k.public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo)
if pub(cert.public_key()) != pub(key.public_key()):
    sys.exit("::error::The KEYSTORE_B64 secret doesn't match this app's certificate. Re-paste it.")
out, password = sys.argv[1], sys.argv[2].encode()
open(out, "wb").write(pkcs12.serialize_key_and_certificates(b"groove", key, cert, None, BestAvailableEncryption(password)))
print("Signing with the saved key")
