import noLoginNeeded from "../common/apiConfig.js";
import  StoreProcedure  from "../common/mySqlStoreProcedure.js";
import ProcedureCaller from "../core/procedure.caller.js";
import logger from "../common/log.js";
import jwtHelper from "../helper/jwt.helper.js";
import appConstants from "../common/appConstants.js";


class TokenVerifier {
    static isLoginRequired(path) {
        return !noLoginNeeded.some((route) => path.includes(route));
    }

    static async verifyAndValidateToken(token, req, res) {
        try {
            const authDecodedData = await jwtHelper.verifyToken(token);
            if (!authDecodedData) throw new Error("Invalid token");

            
            req.decoded = authDecodedData;
            const userData = await TokenVerifier.validateToken(req, res);
            if (
                !userData ||
                !userData.executed ||
                !userData.data?.isValidate ||
                !TokenVerifier.validateRequestUrlPath(req, res)
            ) {
                if(userData.executed == 2){
                    return {executed: 2, data: {}, isValidate: false };
                }
                throw new Error("User validation failed");
            }

            return { executed: 1, data: {}, isValidate: true }; 
        } catch (err) {
            logger.error("Token verification failed:", err);
            return { executed: 0, data: {}, isValidate: false };
        }
    }
    static async validateToken(req, res) {
		if (req.decoded.userType == appConstants.USER_TYPE.USER) {
			try {
				const params = [req.decoded.userId];
				const result = await ProcedureCaller.callProcedure(
					StoreProcedure.getUserToken,
					params
				);
				if (result[0]?.length > 0) {
                    let userDetail = result[0][0];
                    if(userDetail.isActive == 0){
                        return {
                            executed: 2,
                            data: {
                                isValidate: false,
                            },
                        };
                    }
					return {
						executed: 1,
						data: {
							isValidate: true,
						},
					};
				}
				return {
					executed: 0,
					data: {
						isValidate: false,
					},
				};
			} catch (error) {
				throw error;
			}
		}else if (req.decoded.userType == appConstants.USER_TYPE.ADMIN) {
            try {
                const params = [req.decoded.adminId];
                const result = await ProcedureCaller.callProcedure(
                    StoreProcedure.getAdminToken,
                    params
                );
                if (result[0]?.length > 0) {
                    return {
                        executed: 1,
                        data: {
                            isValidate: true,
                        },
                    };
                }
                return {
                    executed: 0,
                    data: {
                        isValidate: false,
                    },
                };
            } catch (error) {
                throw error;
            }
        }
		return {
			executed: 0,
			data: {
				isValidate: false,
			},
		};
	}
    static validateRequestUrlPath(req) {
        const { userType } = req.decoded;
        const path = req.path;

        if (userType === appConstants.USER_TYPE.USER) {
            return (
                path.includes("/user/") || 
                path.includes("/common/") || 
                path.includes("/admin/") ||
                path.includes("/common/")
            );
        } else if (userType === appConstants.USER_TYPE.ADMIN) {
            return (
                path.includes("/common/") ||
                path.includes("/admin/") ||
                path.includes("/common/")
            );
        }
        return false;
    }
}

export default TokenVerifier;