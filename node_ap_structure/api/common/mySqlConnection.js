import mysql from 'mysql2';
import config from './config.js';

class Database {
    constructor() {
        this.connection = null;
    }

    initialize() {
		this.connection = mysql.createPool({
			host: config.DB_HOST,
			user: config.DB_USER,
			password: config.DB_PASSWORD,
			database: config.DB,
			charset: 'utf8mb4',
			multipleStatements: true
		});

        return this.testConnection();
    }

    testConnection() {
        return new Promise((resolve, reject) => {
            this.connection.getConnection((err) => {
                if (err) {
                    console.error('Database connection error:', err);
                    reject(err);
                } else {
                    console.log("Database is connected ... \n\n");
                    resolve(this.connection);
                }
            });
        });
    }

    getConnection() {
        return this.connection;
    }
}

const database = new Database();
database.initialize()
    .then(() => {
        // console.log('Database initialized successfully');
    })
    .catch((error) => {
        console.error('Failed to initialize database:', error);
    });

export default database.getConnection();
