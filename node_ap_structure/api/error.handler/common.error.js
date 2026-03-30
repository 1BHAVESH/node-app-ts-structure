import localizeString from "../localization/localize.string.js";


class CommonError extends Error {
    constructor({ key, status = 400, code = 1000, details = null, language = "en", data = {}, dynamicParams = {} }) {
        super();

        this.name = this.constructor.name;
        this.messageKey = key;
        this.message = localizeString.localize(key, language, dynamicParams);
        this.status = status;
        this.code = code;
        this.details = details;
        this.data = data;
    }
}

export default CommonError;