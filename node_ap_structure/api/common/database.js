import connection from './mySqlConnection.js';
import QueryHelper from '../helper/query.helper.js';

export function executeQuery(sp, data, res, callback) {
    connection.query(sp, data, function (err, rows, fields) {
        if (!err) {
            callback(rows);
        } else {
            console.log("error in database: ", err);
            // res?.status(503).json({ status: appConstants.ServerError_StatusCode, message: err });
        }
    });
}



export function executeQueryWithReturn(sp, data) {
    return new Promise((resolve, reject) => {
        // Instantiate the class with the query string
        const queryHelper = new QueryHelper(sp);

        // Prepare the parameters by adding `null` where necessary
        let params = queryHelper.prepareParameters(data);

        connection.getConnection((err, connection) => { // Explicitly acquiring a connection
            if (err) {
                console.error("Error acquiring connection: ", err);
                return reject(err); // Handle error acquiring connection
            }

            connection.query(sp, params, (err, rows) => {
                connection.release(); // Explicitly release connection after query
                if (err) {
                    console.error("Error executing query: ", err, 'stackstacs', err.stack);
                    return reject(err);
                }

                Object.assign(rows, {
                    exists: () => rows?.length > 0 && rows[0] != null,
                    data: () => rows[0]?.[0],
                    record: (firstIndex = 0, secondIndex) => secondIndex != null ? rows[firstIndex]?.[secondIndex] : rows[firstIndex]
                });

                resolve(rows);
            });
        });
    });
}

