import config from './config.js';
const appConstants = {
    // need to manage stripe account credentials and environment here
    jwtSecret: config.JWT_SECRET,
    jwtExpiredTime: "365days",
    jwtExpiresIn: '15m',


    AWS_ACCESS_KEY_ID: config.AWS_ACCESS_KEY, 
    AWS_SECRET_ACCESS_KEY: config.AWS_SECRET_ACCESS_KEY,
    AWS_REGION: config.AWS_REGION,
    AWS_BUCKET_NAME: config.AWS_BUCKET_NAME,
    S3_BASE_URL: config.c,

    FMP_API_KEY: "",   // Client API Auth Key



    FIREBASE_WEB_API_KEY: "",

    USER_TYPE: {
        USER: 1,
        ADMIN: 2,
    }
};

export default appConstants;