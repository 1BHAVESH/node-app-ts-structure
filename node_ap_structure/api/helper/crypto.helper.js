import crypto from 'crypto';
import appConstants from '../common/appConstants.js';
class CryptoService {
  constructor(secret) {
    this.algorithm = 'aes-256-cbc';
    this.key = crypto.createHash('sha256').update(secret).digest(); // 32 bytes key
    this.ivLength = 16;
    this.cryptoStaticSecretKey = Buffer.from("320B353CA4FDC4B20DFGG2FCF93581FA9A1BFE0495D6B1571F166DADB2B523AB", "hex"); // Ensure the secret key is exactly 32 bytes (64 hex characters)
    this.cryptoStaticIv = Buffer.from("F4A41251B3FDD49F43097F021FGHRTDD", "hex"); // Ensure the IV is exactly 16 bytes (32 hex characters)
  }

  encryptPassword(recievedPassword) {
    const iv = crypto.randomBytes(this.ivLength);
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
    let encrypted = cipher.update(recievedPassword, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
  }

  decryptPassword(encryptedDataWithIv) {
    const [ivHex, encryptedData] = encryptedDataWithIv.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  matchPassword(plainPassword, encryptedPassword) {
    try {
      const decrypted = this.decryptPassword(encryptedPassword);
      return decrypted === plainPassword;
    } catch (err) {
      return false;
    }
  }
    // Encrypt function
    encryptByCrypto(text) {
        const cipher =  crypto.createCipheriv(this.algorithm, this.cryptoStaticSecretKey, this.cryptoStaticIv);
        let encrypted = cipher.update(text, "utf8", "hex");
        encrypted += cipher.final("hex");
        return encrypted; // No need to store IV separately
    }

    // Decrypt function
    decryptByCrypto(encryptedData) { 
        const decipher = crypto.createDecipheriv(this.algorithm, this.cryptoStaticSecretKey, this.cryptoStaticIv);
        let decrypted = decipher.update(encryptedData, "hex", "utf8");
        decrypted += decipher.final("utf8");
        return decrypted;
    }
}

const cryptoService = new CryptoService(appConstants.jwtSecret);
export default cryptoService;
