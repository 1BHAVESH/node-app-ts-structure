import appConstants from "../common/appConstants.js";
import jwt from 'jsonwebtoken';

class JWTService {
  constructor() {
    this.secret = appConstants.jwtSecret;
    this.expiresIn = appConstants.jwtExpiredTime;
  }

  async generatejwtTokenWithData(data) {
    let token = await jwt.sign(data, this.secret, {
      expiresIn: this.expiresIn,
    });
    return token;
  }
  async generatejwtTokenWithDataAndExpiry(data, expiry) {
    let token = await jwt.sign(data, this.secret, {
      expiresIn: expiry,
    });
    return token;
  }

  async verifyToken(token) {
    try {
      const decodedToken = await jwt.verify(token, this.secret);
      return decodedToken;
    } catch (error) {
      return false;
    }
  }
}

export default new JWTService();
