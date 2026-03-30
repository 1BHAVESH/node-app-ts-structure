import ProcedureCaller from "../../core/procedure.caller.js";
import StoreProcedure from "../../common/mySqlStoreProcedure.js";
class CronService {
    async checkSubscriptionStatus(){
        try{
            await ProcedureCaller.callProcedure(StoreProcedure.checkSubscriptionStatusByCron, []);
        }catch(error){
            console.error("Error checking subscription status:", error);
        }
    }
}

export default new CronService();