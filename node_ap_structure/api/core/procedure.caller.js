import {executeQueryWithReturn} from '../common/database.js';
class ProcedureCaller {
    // This function calls the specified stored procedure with the provided parameters
    static async callProcedure(procedureName, ...params) {
        try {
            const sql = `CALL ${procedureName}(${params.map(() => '?').join(', ')})`;
            // Execute the stored procedure with params
            const rows = await executeQueryWithReturn(sql, params); 
            return  rows;
        } catch (error) {
            console.log("Database Failed error====>>>",error)
            throw new Error(error) 
        }
    }
}

export default  ProcedureCaller;