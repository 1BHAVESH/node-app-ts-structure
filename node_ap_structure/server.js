import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import Middleware from './api/middleware/middleware.js';
import config from './api/common/config.js';
import fileUpload from 'express-fileupload';
import v1 from './api/routes/v1.routes.js';
import './cron.job.js'; /* All crons initialize */

class Server {
    constructor() {
        this.app = express();
        this.port = config.PORT;
        this.initializeMiddlewares();
        this.initializeRoutes();
    }

    initializeMiddlewares() {
        this.app.use(bodyParser.urlencoded({ extended: false }));
        this.app.use(bodyParser.json({ limit: '50mb' }));
        this.app.use(fileUpload());
        this.app.use(express.static('public'));
        this.app.use(cors());

        // middleware for authentication
        this.app.use(Middleware.verifyToken);
        this.app.use(Middleware.printLogs);
        this.app.use(Middleware.logAllRequests);
    }

    initializeRoutes() {
        this.app.use('/api/v1/', v1);
        this.app.use("*", (req, res) => {
            res.send("API Not Found");
        });
    }

    start() {
        this.app.listen(this.port, () => {
            console.log(`Node RESTful API server started on ${this.port}`);
        });
    }
}

const server = new Server();
server.start();
export default server.app;