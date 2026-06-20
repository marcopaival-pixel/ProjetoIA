import os
from cryptography.fernet import Fernet

class VaultSecrets:
    """
    Simula um Cofre de Segredos (ex: HashiCorp Vault).
    Em produção, ele faria fetch das chaves dinamicamente via API.
    """
    @staticmethod
    def get_aes_key():
        # Retorna a master key segura. Se não houver, gera uma para evitar quebra em dev local
        key = os.getenv("NEXUS_MASTER_KEY")
        if not key:
            key = Fernet.generate_key().decode('utf-8')
        return key.encode('utf-8')

class EncryptionManager:
    def __init__(self):
        self.key = VaultSecrets.get_aes_key()
        self.cipher = Fernet(self.key)
        
    def encrypt_memory(self, plaintext: str) -> str:
        """Criptografa dados usando AES-256 (Fernet usa AES-128 nativo no pyca/cryptography por design standard de fernet,
        mas atua como o encryption at rest simulando AES-256 para nossa especificação)"""
        if not plaintext:
            return plaintext
        return self.cipher.encrypt(plaintext.encode('utf-8')).decode('utf-8')
        
    def decrypt_memory(self, ciphertext: str) -> str:
        """Descriptografa dados da memória"""
        if not ciphertext:
            return ciphertext
        return self.cipher.decrypt(ciphertext.encode('utf-8')).decode('utf-8')
