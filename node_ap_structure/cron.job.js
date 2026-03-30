import nodeCron from 'node-cron';
import CronService from './api/service/v1/cron.service.js';

nodeCron.schedule('*/30 * * * * *',()=> {
    console.log("Cron job executed for admin subscription status");
    CronService.checkSubscriptionStatus(); // for admin subscription status
});