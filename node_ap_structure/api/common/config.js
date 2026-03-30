process.env.NODE_ENV = process.argv[2] || "dev"; // do not remove this line
//pm2 start server.js -- dev
export default (() => {
    console.log("Environment:",process.env.NODE_ENV);
    switch (process.env.NODE_ENV) {
        case "dev":
            return {
                   DB_HOST: 'localhost',
                DB_USER: 'root',
                DB_PASSWORD: 'manager',
                DB: 'demo3',
                PORT: 3001,
                JWT_SECRET: "",
                SEND_BIRD_KEY: "",
                AWS_ACCESS_KEY: "",
                AWS_SECRET_ACCESS_KEY: "",
                AWS_REGION: "",
                FIREBASE_CONFIG: "",
                FIREBASE_DB: "",
                AWS_BUCKET_NAME: "",
                S3_BASE_URL: "",
            };  
        default:
            return {
                DB_HOST: 'localhost',
                DB_USER: 'root',
                DB_PASSWORD: 'manager',
                DB: 'demo3',
                PORT: 3001,
                JWT_SECRET: "",
                SEND_BIRD_KEY: "",
                AWS_ACCESS_KEY: "",
                AWS_SECRET_ACCESS_KEY: "",
                AWS_REGION: "",
                FIREBASE_CONFIG: "",
                FIREBASE_DB: "",
            };
    }
})();

// export default config;