import logger from "../common/log.js";
import CommonService from "../service/v1/common.service.js";

class RequestLogger {
    constructor(req, res) {
        this.req = req;
        this.res = res;
        this.chunks = [];
        this.responseBody = null;
        this.setupResponseInterceptors();
    }

    setupResponseInterceptors() {
        const originalWrite = this.res.write;
        const originalEnd = this.res.end;

        this.res.write = (chunk, ...args) => {
            if (chunk) this.chunks.push(chunk);
            return originalWrite.apply(this.res, [chunk, ...args]);
        };

        this.res.end = (chunk, ...args) => {
            if (chunk) this.chunks.push(chunk);
            setImmediate(() => this.logRequestResponse());
            return originalEnd.apply(this.res, [chunk, ...args]);
        };
    }

    getRequestLog() {
        return {
            url: `${this.req.protocol}://${this.req.get("host")}${this.req.originalUrl}`,
            method: this.req.method,
            body: this.req.body,
            header: this.req.headers,
            timestamp: new Date().toISOString(),
        };
    }

    getResponseBody() {
        if (this.responseBody) return this.responseBody;
        if (this.chunks.length > 0) {
            try {
                return Buffer.concat(this.chunks).toString("utf8");
            } catch (err) {
                logger.error("Error parsing response body:", err);
            }
        }
        return null;
    }

    async logRequestResponse() {
        try {
            const reqLog = this.getRequestLog();
            const responseBody = this.getResponseBody();
            await CommonService.saveLog(
                JSON.stringify(reqLog.url),
                JSON.stringify(reqLog.header),
                JSON.stringify(reqLog.body),
                JSON.stringify(responseBody)
            );
        } catch (err) {
            logger.error("Error logging request/response:", err);
        }
    }
}

export default RequestLogger;