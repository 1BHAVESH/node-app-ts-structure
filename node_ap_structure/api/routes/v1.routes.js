import express from "express";
import UserConstroller from '../controller/v1/user.controller.js';
// import DemoApiService from "../service/v1/DemoApi.service.js";
import CommonService from "../service/v1/common.service.js";



class Routes {
  constructor() {
    this.router = express.Router();
    this.initializeRoutes();
  }

  initializeRoutes() {
    //#region User API
    this.router.route("/user/signUp").post(UserConstroller.signUp);
    this.router.route("/user/login").post(UserConstroller.login);
    this.router.route("/user/logout").post(UserConstroller.logout);
    this.router.route("/user/deleteAccount").post(UserConstroller.deleteUserAccount);
    this.router.route("/user/verifySignUpMail").post(UserConstroller.verifySignUpMail);
    this.router.route("/user/forgotPassword").post(UserConstroller.forgotPassword);
    this.router.route("/user/resetPassword").post(UserConstroller.resetPassword);
    this.router.route("/user/changePassword").post(UserConstroller.changePassword);
    this.router.route("/user/getProfile").get(UserConstroller.getProfile);
    this.router.route("/user/updateProfile").post(UserConstroller.updateProfile);
    
    //#region Policy Page API
    this.router.route("/user/getPolicyPageByType").get(UserConstroller.getPolicyPageByType);
   

    //#region Insight API
    // this.router.route("/user/getStockThemes").get(UserConstroller.getStockThemes);
    this.router.route("/user/getMainHeaderStockQuotes").get(UserConstroller.getMainHeaderStockQuotes);   
    this.router.route("/user/getInsightStocks").get(UserConstroller.getInsightStocks);   
    this.router.route("/user/searchStockTicker").get(UserConstroller.searchStockTicker);   
    this.router.route("/user/getStockTickerDetail").get(UserConstroller.getStockTickerDetail); 

    //#region Common API
    this.router.route('/common/uploadMedia').post(CommonService.uploadMedia); 
  }
}

export default new Routes().router; 
