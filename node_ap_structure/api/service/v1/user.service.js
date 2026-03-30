import StoreProcedure from './../../common/mySqlStoreProcedure.js';
import CryptoService from "../../helper/crypto.helper.js";
import ProcedureCaller from "../../core/procedure.caller.js";
import jwtHelper from "../../helper/jwt.helper.js";
import EmailHandler from "../../helper/email.helper.js";
import appConstants from "../../common/appConstants.js";
import CommonService from './common.service.js';
import firebase from './../../firebase/firebase.js'
import config from '../../common/config.js';
import FmpApiService from './fmpApi.service.js';
import CommonError from '../../error.handler/common.error.js';
import axios from 'axios';
import LocalizationKeys from '../../localization/localization.keys.js';
import { executeQueryWithReturn } from "./../../common/database.js"
import ValuationService from "./valuation.service.js";
import SubscriptionService from "./subscription.service.js";
import DemoApiService from "./demoApi.service.js";
import moment from 'moment';
import dayjs from "dayjs";
import emailTemplates from '../../common/email.template.js';
class UserService {
    static async signUp(request, resolve) {
        
        try {
            const { email,password,firstName,lastName} = request.body;
            let timezoneoffset = request.headers.timezoneoffset ? parseInt(request.headers.timezoneoffset) : 19800000;
            
            const hashedPassword = CryptoService.encryptPassword(password); 
            const params = [email?.trim(),hashedPassword,firstName ?? "",lastName ?? "",timezoneoffset];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.userSignUp,params);
            console.log("result",result);
            if(result[0][0].res == 2){
                return({executed: 2, data: {}});
            }
            let userDetail =  result[1][0];
            delete userDetail.password;
            const payload = {
                userId: userDetail.id,
                userType: appConstants.USER_TYPE.USER,
            };
            // const jwt = await jwtHelper.generatejwtTokenWithData(payload);
            // userDetail.token = jwt;
    
            userDetail.profileLink = userDetail.profileLink?.length > 3 ? appConstants.S3_BASE_URL + userDetail.profileLink : "";
            // let emailSubject = "Alphatopia- Sign Up Verification.";
            let emailTemplateId = emailTemplates.signup_verification_user_EN;
            let verificationLink =`${config.USER_WEB_BASE_URL}signup-verification?token=` + await jwtHelper.generatejwtTokenWithDataAndExpiry({userId: userDetail.id}, "1m");
            let paramsObj = {
                Name: userDetail.firstName.concat(" ").concat(userDetail.lastName),
                Link: verificationLink
            }
            await EmailHandler.sendEmail(userDetail.email, undefined, emailTemplateId, paramsObj, {});
            return({executed: 1, data: {}});
        } catch (error) {
            console.log("error ====>>>",error)
            throw new Error('Failed to login user');
        }
    }
    static async login(request, resolve) {
        try {
            let timezoneoffset = request.headers.timezoneoffset ? parseInt(request.headers.timezoneoffset) : 19800000;
            const result = await ProcedureCaller.callProcedure(StoreProcedure.userLogin,[request.body.email,timezoneoffset]);
            console.log("result",result);
            if(result[0][0].res == 0){
                return({executed: 2, data: {}});
            }
            if(result[1]?.length == 0){
                return({executed: 2, data: {}});
            }
            let userDetail = result[1][0] ?? {};
            let permissions = result[2] ?? {};
            userDetail.permissions = permissions;
            if(userDetail.isActive == 0){
                return({executed: 5, data: {}});
            }
            console.log("userDetail", userDetail);
            const isMatched = CryptoService.matchPassword(request.body.password, userDetail.password);
            console.log("isMatched", isMatched);
            if(!isMatched){
                return({executed: 3, data: {}});
            } 
            if(userDetail.isMailVerified == 0){
                return({executed: 4, data: {}});
            }
            const payload = {
                userId: userDetail.id,
                userType: appConstants.USER_TYPE.USER,
            };
            const jwt = await jwtHelper.generatejwtTokenWithData(payload);
            userDetail.token = jwt;
            delete userDetail.password;
            userDetail.profileLink = userDetail.profileLink?.length > 3 ? appConstants.S3_BASE_URL + userDetail.profileLink : "";
            return({executed: 1, data: userDetail});
        
        } catch (error) {
            console.log("error ====>>>",error)
            throw new Error('Failed to login user');
        }
    } 
    static async logout(request, resolve) {
        try {
            // const result = await ProcedureCaller.callProcedure(StoreProcedure.userLogout,[request.decoded.userId]);    
            // if(result[0][0].res == 0){
            //     return({executed: 0, data: {}});
            // }
            return({executed: 1, data: {}});
        } catch (error) {
            console.log("error ====>>>",error)
            throw new Error('Failed to login user');
        }
    } 
    static async deleteUserAccount(request, response) {
        try{
            const params = [request.decoded.userId];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.deleteUserAccount,params);
            if(result[0][0].res == 0){
                return({executed: 0, data: {}});
            }
            if(result[1][0]?.subscriptionId){
                await SubscriptionService.cancelSubscriptionOnStripe({subscriptionId: result[1][0]?.subscriptionId});
            }
            return({executed: 1, data: {}});
        }catch(error){
            console.log("error ====>>>", error);
            throw new Error('Failed to delete user account');
        }
    }
    static async verifySignUpMail(request,response) {
        try{
            let {token} = request.body;
            let decryptToken = await jwtHelper.verifyToken(token);
            if(!decryptToken) {
                return({executed: 2, data: {}});
            }
            // console.log("decryptToken", decryptToken);
            let params = [decryptToken.userId];
            const result  = await ProcedureCaller.callProcedure(StoreProcedure.verifySignUpMail,params);
            // console.log("result", result);
            if(result[0][0].res == 0){
                return({executed: 0, data: {}});
            }
            return({executed: 1 ,data: {}});
            // let userDetail = result[1][0];
            // let emailTemplateId = emailTemplates.signup_verification_user_EN;
            // let verificationLink =`${config.USER_WEB_BASE_URL}signup-verification?token=` + await jwtHelper.generatejwtTokenWithData({userId: userDetail.id});
            // let paramsObj = {
            //     Name: userDetail.firstName.concat(" ").concat(userDetail.lastName),
            //     Link: verificationLink
            // }
            // await EmailHandler.sendEmail(decryptToken.email, undefined, emailTemplateId, paramsObj, {});
        }catch(error){
            console.log("error ====>>>", error);
            throw new Error('Failed to verify sign up mail');
        }
    }
    static async socialLogin(request, resolve) {
        try {
            const { idToken } = request.body;
            firebase.auth().verifyIdToken(idToken, async(error, decodedToken) => {
                if (error) {
                  return({ executed: 3, message: "Invalid ID token" });
                }

                const uid = decodedToken.uid;
                const email = decodedToken.email;
                const signInProvider = decodedToken.firebase?.sign_in_provider;
            
                let loginType = 0;
                if (signInProvider === "google.com") loginType = 2; //google
                else if (signInProvider === "facebook.com") loginType = 3; //"Facebook"
                let params = [email, uid,loginType];
                const result = await ProcedureCaller.callProcedure(StoreProcedure.userSocialLogin,params);
                console.log("result",result);
                if(result[0][0].res == 2){
                    return({executed: 2, data: {}});
                }
                let userDetail = result[1][0];
                const payload = {
                    userId: userDetail.id,
                    userType: appConstants.USER_TYPE.USER,
                };
                const jwt = await jwtHelper.generatejwtTokenWithData(payload);
                userDetail.token = jwt;
                delete userDetail.password;
                userDetail.profileLink = userDetail.profileLink?.length > 3 ? appConstants.S3_BASE_URL + userDetail.profileLink : "";
                return({executed: 1, data: userDetail});
            });
        } catch (error) {

            console.log("error ====>>>", error);
            throw new Error('Invalid ID token');
        }
    }
    static async forgotPassword(request,response) {
        try{
            const {email} = request.body;
            const params = [email];
            const result  = await ProcedureCaller.callProcedure(StoreProcedure.checkEmailForResetPassword,params);
            if(result[0][0]?.res === 2){
                return({executed: 2 ,data: {}});
            }
            let emailSubject = "Alphatopia - Reset Password";
            let emailTemplateId = emailTemplates.forgot_password_user_EN;
            let resetLink = `${config.USER_WEB_BASE_URL}reset-password?token=` + await jwtHelper.generatejwtTokenWithDataAndExpiry({userId: result[1][0].id}, "15m");
            let paramsObj = {
                Name: result[1][0].firstName.concat(" ").concat(result[1][0].lastName),
                Link: resetLink
            }
            await EmailHandler.sendEmail(email, undefined, emailTemplateId, paramsObj, {});
            return({executed: 1 ,data: {}});
        }catch(error){
            console.log("error ====>>>", error);
            throw new Error('Failed to send reset password email');
        }
    }
    static async changePassword(request,response) {
        try{
            let {oldPassword,newPassword} = request.body;
            let userDetail = await ProcedureCaller.callProcedure(StoreProcedure.getUserProfile,[request.decoded.userId]);
            if(userDetail[0][0].res == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            let isMatched = CryptoService.matchPassword(oldPassword, userDetail[0][0].password);
            if(!isMatched){
                throw new CommonError({status: 400, key: LocalizationKeys.PASSWORD_INCORRECT_MSG, language: request.headers["language"],data: {}});
            }
            let encryptPassword = CryptoService.encryptPassword(newPassword);
            let params = [request.decoded.userId,encryptPassword];
            const result  = await ProcedureCaller.callProcedure(StoreProcedure.changeUserPassword,params);
            if(result[0][0].res == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: {}});    
        }catch(error){
            console.log("error ====>>>", error);
            throw error;
        }
    }
    static async resetPassword(request,response) {
        try{
            let {token,password} = request.body;
            let decryptToken = await jwtHelper.verifyToken(token);
            if(!decryptToken) {
                return({executed: 2 ,data: {}});
            }
            let encryptPassowrd = CryptoService.encryptPassword(password);
            let params = [decryptToken.userId,encryptPassowrd];
            const result  = await ProcedureCaller.callProcedure(StoreProcedure.resetUserPassword,params);
            if(result[0][0].res == 0){
                return({executed: 3, data: {}});
            }
            return({executed: 1 ,data: {}});
        }catch(error){
            console.log("error ====>>>", error);
            throw new Error('Failed to send reset password email');
        }
    }
    static async getProfile(request, response) {
        try {
            const params = [request.decoded.userId];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.getUserProfile, params);
            console.log("result", result);
            if (result[0]?.length == 0) {
                return { executed: 0, data: {} };
            }      

            let userDetail = result[0][0];
            let subscriptionDetail = result[1][0] ?? {};
            if(Object.keys(subscriptionDetail)?.length > 0){
                userDetail.subscriptionDetail = subscriptionDetail;
            }else{
                userDetail.subscriptionDetail = {
                    isPlanActive: 0,
                    isAutoRenew : 0,
                    startTime: "",
                    endTime: "",
                    planType : "",
                    isActiveTrialPlan : 0
                };
            }
            delete userDetail.password;
            userDetail.halfProfileLink =  userDetail.profileLink ?? "";            
            userDetail.profileLink = userDetail.profileLink?.length > 3 ? appConstants.S3_BASE_URL + userDetail.profileLink : "";    
            userDetail.permissions = result[2] ?? {};
            return { executed: 1, data: userDetail };
        } catch (error) {
            console.log("error ====>>>", error);
            throw new Error('Failed to get user profile');
        }
    }  
    static async updateProfile(request, response) {
        try {
            let {firstName,lastName, profileLink = ""} = request.body;
            let timezoneoffset = request.headers.timezoneoffset ? parseInt(request.headers.timezoneoffset) : 19800000;
            const params = [
                request.decoded.userId,
                firstName ?? "", 
                lastName ?? "" ,
                profileLink ?? "" ,
                timezoneoffset
            ];

            const result = await ProcedureCaller.callProcedure(StoreProcedure.updateUserProfile, params);
            console.log("result", result);
            if (result[0][0].res == 0) {
                return { executed: 0, data: {} };
            }  

            let userDetail = result[1][0];
            delete userDetail.password;
            userDetail.profileLink = userDetail.profileLink?.length > 3 ? appConstants.S3_BASE_URL + userDetail.profileLink : "";            
            return { executed: 1, data: userDetail };
        } catch (error) {
            console.log("error ====>>>", error);
            throw new Error('Failed to get user profile');
        }
    } 
    static async getPolicyPageByType(request, response) {
        try {
            const {type} = request.query;
            const result = await ProcedureCaller.callProcedure(StoreProcedure.getPolicyPageByType, [type]);
            if(result[0].length == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.DATA_NOT_FOUND, language: request.headers["language"],data: []});
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: result[0][0]});
        } catch (error) {
            console.log("error ====>>>", error);
            throw error;
        }
    }
    static async getMainHeaderStockQuotes(request, response) {
        try {
            const stockQuoteResponse = await FmpApiService.getStockQuote(request, response,{params: {symbol: "^DJI,^GSPC,^IXIC"}});
            const stockQuoteList = stockQuoteResponse?.data ?? [];
            
            let resObj = {
                DIA: stockQuoteList.find(item => item.symbol === "^DJI"),
                SPY: stockQuoteList.find(item => item.symbol === "^GSPC"),
                QQQ: stockQuoteList.find(item => item.symbol === "^IXIC")
            }       
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: resObj});
        } catch (error) {
            console.log("error ====>>>", error);
            throw error;
        }
    }
    static async getInsightStocks(request, response) {
        try {
            let {themeEnum = ""} = request.query;
            console.log("themeEnums ====>>>>",themeEnum)
            const FMP_STOCK_THEME_ENUMS = appConstants.FMP_STOCK_THEME_ENUMS;
            let stockList = [];
            switch (themeEnum) {
                case FMP_STOCK_THEME_ENUMS.S_AND_P_500:{
                    const sp500Response = await FmpApiService.getSP500ConstituentStable(request, response);
                    const sp500List = sp500Response?.data ?? []; 
                    let groupingSymbols = sp500List.map(sp500Data => { return sp500Data.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                        return {
                            symbol: fmpQuoteData.symbol,
                            name: fmpQuoteData.name,
                            price: fmpQuoteData.price,
                            percentChange: fmpQuoteData.changePercentage,
                            marketCap: fmpQuoteData.marketCap,
                            logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                        }
                    })
                    stockList.sort((a, b) => b.marketCap - a.marketCap);
                
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.MOST_TRENDING:{
                    const [gainers, losers, actives] = await Promise.all([
                        await FmpApiService.getGainersStock(request, response),
                        await FmpApiService.getLosersStock(request, response),
                        await FmpApiService.getMostActiveStock(request, response)
                      ]);
                 
                      const seen = new Set();
                      const gainerList = gainers.data ?? [];
                      const loserList = losers.data ?? [];
                      const activeList = actives.data ?? [];

                      const uniqueGainers = gainerList.filter(s => !seen.has(s.symbol) && seen.add(s.symbol));
                      const uniqueLosers = loserList.filter(s => !seen.has(s.symbol) && seen.add(s.symbol));
                      const uniqueActives = activeList.filter(s => !seen.has(s.symbol) && seen.add(s.symbol));

                      const finalSequence = [];
                      let i = 0;

                      // Loop in chunks of 10: Gainers → Losers → Actives
                      while (i < Math.max(uniqueGainers.length, uniqueLosers.length, uniqueActives.length)) {
                        finalSequence.push(...uniqueGainers.slice(i, i + 10));
                        finalSequence.push(...uniqueLosers.slice(i, i + 10));
                        finalSequence.push(...uniqueActives.slice(i, i + 10));
                        i += 10;
                      }
                      let groupingSymbols = finalSequence.map(stockData => { return stockData.symbol})
                      let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                      const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                      const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                      stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.ARTIFICIAL_INTELLIGENCE:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { sector : "Technology", limit : 300}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.CLOUD:{ //pending stable
                    const fmpStockScreenerResponse = await FmpApiService.searchStockTicker(request, response, {query: { search : "cloud", limit : 100}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.ELECTRIC_VEHICLES:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { industry : "Auto - Dealerships,Auto - Recreational Vehicles,Auto - Manufacturers,Auto - Parts"}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.DIGITAL_HEALTHCARE:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { sector : "Healthcare", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                // case FMP_STOCK_THEME_ENUMS.CYBER_SECURITY:{
                   
                //     let quotePayload = {params: {symbol: Array.from(allTickers).join(',')}};
                //     const fmpQuoteResponse = await FmpApiService.getStockQuote(request, response,quotePayload);
                //     const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                //     stockList = fmpQuoteList.map(fmpQuoteData => {
                //           return {
                //               symbol: fmpQuoteData.symbol,
                //               name: fmpQuoteData.name,
                //               price: fmpQuoteData.price,
                //               percentChange: fmpQuoteData.changesPercentage,
                //               marketCap: fmpQuoteData.marketCap,
                //               logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                //           }
                //       })
                //     break;
                // }
                case FMP_STOCK_THEME_ENUMS.BANKS:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { industry : "Banks,Banks - Diversified,Banks - Regional", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.BIOTECHNOLOGY:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { industry : "Biotechnology", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.CHEMICALS:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { industry : "Chemicals,Chemicals - Specialty", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.FINANCIALSERVICES:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { sector : "Financial Services", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.CONSTRUCTION:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { industry : "Construction", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.ENERGY:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { sector : "Energy", limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.DEVIEND_GROWTH:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, {params: { marketCapMoreThan : "1000000000", dividendMoreThan : 0, limit : 350}});
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                case FMP_STOCK_THEME_ENUMS.GROWTH:{
                    const fmpStockScreenerResponse = await FmpApiService.getStockScreener(request, response, 
                        {   params: 
                            { 
                                revenueGrowthMoreThan: 0,
                                epsGrowthMoreThan: 0,
                                marketCapMoreThan: 1000000000,
                                limit : 350
                            }
                        });
                    const fmpStockScreenerList = fmpStockScreenerResponse?.data ?? []; 
                    let groupingSymbols = fmpStockScreenerList.map(stockData => { return stockData.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                          return {
                              symbol: fmpQuoteData.symbol,
                              name: fmpQuoteData.name,
                              price: fmpQuoteData.price,
                              percentChange: fmpQuoteData.changePercentage,
                              marketCap: fmpQuoteData.marketCap,
                              logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                          }
                      })
                    break;
                }
                default:
                    const sp500Response = await FmpApiService.getSP500ConstituentStable(request, response);
                    const sp500List = sp500Response?.data ?? []; 
                    let groupingSymbols = sp500List.map(sp500Data => { return sp500Data.symbol})
                    let quotePayload = {params: {symbols: groupingSymbols.join(',')}};
                    const fmpQuoteResponse = await FmpApiService.getStockQuoteStable(request, response,quotePayload);
                    const fmpQuoteList = fmpQuoteResponse?.data ?? [];
                    stockList = fmpQuoteList.map(fmpQuoteData => {
                        return {
                            symbol: fmpQuoteData.symbol,
                            name: fmpQuoteData.name,
                            price: fmpQuoteData.price,
                            percentChange: fmpQuoteData.changePercentage,
                            marketCap: fmpQuoteData.marketCap,
                            logoLink: `${appConstants.FMP_API_BASE_URL}image-stock/${fmpQuoteData.symbol}.png`
                        }
                    })
                
                    break;
            }
            let resObj = {
                // pageIndex: 1,
                // pageSize: 20,
                // totalPage: Math.ceil(stockList.length / 20),
                totalRecords: stockList.length,
                stockList: stockList
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: resObj});
        } catch (error) {
            // console.log("error ====>>>", error);
            throw error;
        }
    }
    static async searchStockTicker(request, response) {
        try {
            const { search = ""} = request.query;
            const tickerSearch = await FmpApiService.searchStockTickerStable(request, response,{query: {search, limit : 10}});
            const tickerSearchList = tickerSearch?.data ?? []; 
            tickerSearchList.forEach((item) => {
                item.logoLink = `${appConstants.FMP_API_BASE_URL}image-stock/${item.symbol}.png`
            })
            let resObj = {
                stockList: tickerSearchList
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: resObj});
        } catch (error) {
            // console.log("error ====>>>", error);
            throw error;
        }
    }
    
}
export default UserService;