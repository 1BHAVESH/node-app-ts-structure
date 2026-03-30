// let UserService = require("../../service/v1/user.service");
// let localizeString = require("../../common/localizeString");
import UserService from "../../service/v1/user.service.js";
import validate from "../../validator/validation.utils.js";
import localizeString from "../../localization/localize.string.js";
import ErrorHandler from "../../error.handler/error.handler.js";
import CommonError from "../../error.handler/common.error.js";
import LocalizationKeys from "../../localization/localization.keys.js";
class UserConstroller{
    static async signUp(req, res) {
        try{
            // console.log("req.body", req.body);
            if (validate.fieldValidation(req.body.email)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("EMAIL_REQUIRED", req.headers["language"]) });
            } else if (validate.fieldValidation(req.body.password)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("PASSWORD_REQUIRED", req.headers["language"]) });
            }else if (validate.fieldValidation(req.body.firstName)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("NAME", req.headers["language"]) });
            }else if (validate.fieldValidation(req.body.lastName)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("NAME", req.headers["language"]) });
            }
    
    
            const info = await UserService.signUp(req, res);
            if (info.executed == 1) {
                // EMAIL_VERIFICATION_MSG
                return res.json({ status: 200, data: info.data, message: localizeString.localize("EMAIL_VERIFICATION_MSG", req.headers["language"]) });
            } else if (info.executed == 2) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("EMAIL_ALREADY_EXISTS", req.headers["language"]) });
            } else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
            }
        }catch (error) {
            console.log(error);
            return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
        }
    }

    static async login(req, res) {
        try{
            await validate.validateFields(req,res,["email","password"],"required");
            console.log("req.body", req.body)
            const info = await UserService.login(req, res);
            if (info.executed == 1) {
                return res.json({ status: 200, data: info.data, message: localizeString.localize("LOGIN_SUCCESSFULLY_MSG", req.headers["language"]) });
            }else if (info.executed == 2) {  
                return res.json({ status: 400, data: {}, message: localizeString.localize("INVALID_EMAIL_MSG", req.headers["language"]) });
            }else if (info.executed == 3) {  
                return res.json({ status: 400, data: {}, message: localizeString.localize("PASSWORD_INCORRECT_MSG", req.headers["language"]) });
            }else if (info.executed == 4) {  
                return res.json({ status: 400, data: {}, message: localizeString.localize("LOGIN_EMAIL_VERIFICATION_MSG", req.headers["language"]) });
            }else if (info.executed == 5) {  
                return res.status(403).json({ status: 403, data: {}, message: localizeString.localize("USER_INACTIVE_MSG", req.headers["language"]) });
            }else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("LOGIN_FAILED_MSG", req.headers["language"]) });
            }
        }catch (error) {
            ErrorHandler.handleError(res,error);
        }
    }
    static async logout(req, res) {
        try{
            const info = await UserService.logout(req, res);
            if (info.executed == 1) {
                return res.json({ status: 200, data: info.data, message: localizeString.localize("LOGOUT_SUCCESS_MSG", req.headers["language"]) });
            }else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
            }
        }catch (error) {
            console.log(error);
            return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
        }
    }
    static async deleteUserAccount(req, res) {
        try{
            const info = await UserService.deleteUserAccount(req, res);
            if (info.executed == 1) {
                return res.json({ status: 200, data: info.data, message: localizeString.localize("COMMAN_SUCCESS_MSG", req.headers["language"]) });
            }else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
            }
        }catch (error) {
            return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
        }
    }
    static async verifySignUpMail(req, res) {
        try{
            if (validate.fieldValidation(req.body.token)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("TOKEN_REQUIRED", req.headers["language"]) });
            }

            const info = await UserService.verifySignUpMail(req, res);
            if (info.executed == 1) {
                return res.json({ status: 200, data: info.data, message: localizeString.localize("MAIL_VERIFICATION_MSG", req.headers["language"]) });
            }else if(info.executed == 2){
                return res.json({ status: 400, data: {}, message: localizeString.localize("MAIL_VERIFICATION_TOKEN_EXPIRED", req.headers["language"]) });
            }else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("MAIL_VERIFICATION_FAILED_MSG", req.headers["language"]) });
            }
        }catch (error) {
            console.log(error);
            return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
        }
    }

    static async forgotPassword(req, res) {
        try {
            if(validate.fieldValidation(req.body.email)){
                return res.json({status: 400, data: {}, message: localizeString.localize("EMAIL_REQUIRED",req.headers["language"] ) });    
            }

            const info = await UserService.forgotPassword(req,res);
            if(info.executed == 1){
                return res.json({status: 200, data: info.data, message: localizeString.localize("SENT_MAIL",req.headers["language"] ) });
            }else if(info.executed == 2){
                return res.json({status: 400, data: {}, message: localizeString.localize("INVALID_EMAIL_MSG",req.headers["language"] ) });
            }else{
                return res.json({status: 400, data: {}, message: localizeString.localize("FAILED",req.headers["language"] ) });
            }
        } catch (error) {
          return res.json({status: 400, data: {}, message: localizeString.localize("FAILED",req.headers["language"] ) });
        }
    }

    static async changePassword(req, res) {
        try{
            await validate.validateFields(req,res,["oldPassword","newPassword"],"required");
            await UserService.changePassword(req, res);
        }catch (error) {
            console.log("error ====>>>", error);
            ErrorHandler.handleError(res,error);
        }
    }
    static async resetPassword(req, res) {
        try {
            if(validate.fieldValidation(req.body.token)){
                return res.json({status: 400, data: {}, message: localizeString.localize("TOKEN_REQUIRED",req.headers["language"] ) });    
            }
            if(validate.fieldValidation(req.body.password)){
                return res.json({status: 400, data: {}, message: localizeString.localize("PASSWORD_REQUIRED",req.headers["language"] ) });    
            }

            const info = await UserService.resetPassword(req,res);
            if(info.executed == 1){
                return res.json({status: 200, data: info.data, message: localizeString.localize("COMMAN_SUCCESS_MSG",req.headers["language"] ) });
            }else if(info.executed == 2){
                return res.json({status: 400, data: {}, message: localizeString.localize("FORGOT_PASSWORD_TOKEN_EXPIRED",req.headers["language"] ) });
            }else{
                return res.json({status: 400, data: {}, message: localizeString.localize("FAILED",req.headers["language"] ) });
            }
        } catch (error) {
          return res.json({status: 400, data: {}, message: localizeString.localize("FAILED",req.headers["language"] ) });
        }
    }

    static async getProfile(req, res) {
        try{
        
            const info = await UserService.getProfile(req, res);
            if (info.executed == 1) {
                return res.json({ status: 200, data: info.data, message: localizeString.localize("COMMAN_SUCCESS_MSG", req.headers["language"]) });
            }else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
            }
        }catch (error) {
            console.log(error);
            return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
        }
    }

    static async updateProfile(req, res) {
        try{
            if(validate.fieldValidation(req.body.firstName)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("NAME", req.headers["language"]) });
            }else if (validate.fieldValidation(req.body.lastName)) {
                return res.json({ status: 400, data: {}, message: localizeString.localize("NAME", req.headers["language"]) });
            }
            const info = await UserService.updateProfile(req, res);
            if (info.executed == 1) {
                return res.json({ status: 200, data: info.data, message: localizeString.localize("COMMAN_SUCCESS_MSG", req.headers["language"]) });
            }else {
                return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
            }
        }catch (error) {
            console.log(error);
            return res.json({ status: 400, data: {}, message: localizeString.localize("FAILED", req.headers["language"]) });
        }
    }
    static async getPolicyPageByType(req, res) {
        try{
            await UserService.getPolicyPageByType(req, res);
        }catch (error) {
            // console.log(error);
            ErrorHandler.handleError(res,error);
        }
    }
    static async getMainHeaderStockQuotes(req, res) {
        try{
            await UserService.getMainHeaderStockQuotes(req, res);
        }catch (error) {
            // console.log(error);
            ErrorHandler.handleError(res,error);
        }
    }
    static async getInsightStocks(req, res) {
        try{
            if(validate.fieldValidation(req.query.themeEnum)) {
                throw new CommonError({status: 400, key: LocalizationKeys.TYPE_REQUIRED, language: req.headers["language"] });
            }
            await UserService.getInsightStocks(req, res);
        }catch (error) {
            // console.log(error);
            ErrorHandler.handleError(res,error);
        }
    }
    static async searchStockTicker(req, res) {
        try{
            if(validate.fieldValidation(req.query.search)) {
                throw new CommonError({status: 400, key: LocalizationKeys.SEARCH, language: req.headers["language"] });
            }
            await UserService.searchStockTicker(req, res);
        }catch (error) {
            // console.log(error);
            ErrorHandler.handleError(res,error);
        }
    }
    static async getStockTickerDetail(req, res) {
        try{
            if(validate.fieldValidation(req.query.symbol)) {
                throw new CommonError({status: 400, key: LocalizationKeys.SYMBOL_REQUIRED, language: req.headers["language"] });
            }
            await UserService.getStockTickerDetail(req, res);
        }catch (error) {
            // console.log(error);
            ErrorHandler.handleError(res,error);
        }
    }
}
export default UserConstroller; 