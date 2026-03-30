import CommonError from './common.error.js';
import LocalizationKeys from '../localization/localization.keys.js';
import LocalizeString from '../localization/localize.string.js';
class ErrorHandler {
    static handleError(res, error) {
        if (error instanceof CommonError) {
            return res.status(error.status).json(
                {
                    status: error.status,
                    message: error.message,
                    details: error.details || {},
                    data: error.data || {}

                }
            );
        }

        return res.status(500).json(
            {
                status: 500,
                message: LocalizeString.localize(LocalizationKeys.GENERAL_ERROR, "en"),
                details: error.message || 'Unknown error',
                data: {}
            }
        );
    }
}

export default ErrorHandler;