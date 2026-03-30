import RequestLogger from "./RequestLogger.js";
import TokenVerifier from "../middleware/TokenVerifier.js"
import logger from "../common/log.js";
import date from "../common/date.js";

class Middleware {
	static allowAccess(req, res, next) {
		const corsHeaders = {
			"Access-Control-Allow-Origin": "*",
			"Access-Control-Allow-Methods": "GET, POST, OPTIONS, PUT, PATCH, DELETE",
			"Access-Control-Allow-Headers": "X-Requested-With,content-type",
			"Access-Control-Allow-Credentials": true,
		};

		Object.entries(corsHeaders).forEach(([key, value]) => {
			res.setHeader(key, value);
		});

		next();
	}

	static handleError(req, res, next) {
		const err = new Error(`Not Found: ${req.method}:${req.originalUrl}`);
		logger.error(err);
		err.status = 404;
		next(err);
	}

	static async verifyToken(req, res, next) {
		if (!TokenVerifier.isLoginRequired(req.path)) return next();

		const token = req.headers["authorization"];
		if (!token) {
			return res.status(401).json({
				status: 401,
				message: "No token provided.",
			});
		}

		const verifyDetail = await TokenVerifier.verifyAndValidateToken(token, req, res);
		if ([0,2].includes(verifyDetail.executed) || !verifyDetail.isValidate) {
			if(verifyDetail.executed == 2){
				return res.status(403).json({
					status: 403,
					message: "User is inactive, please try to login again or contact administrator.",
				});
			}
			return res.status(401).json({
				status: 401,
				message:
					"You are forcefully logged out, please try to login again or contact administrator.",
			});
		}
		next();
	}

	static printLogs(req, res, next) {
		logger.info({
			Time: date,
			url: `${req.protocol}://${req.get("host")}${req.originalUrl}`,
			body: req.body,
			header: req.headers,
			clientInfo: "",
		});
		next();
	}

	static logAllRequests(req, res, next) {
		if (req.method !== "OPTIONS") {
			new RequestLogger(req, res);
		}
		next();
	}
}

export default Middleware;