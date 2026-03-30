import cryptoHelper from './crypto.helper.js';
import jwt from 'jsonwebtoken';
import appConstants from '../common/appConstants.js';
import jwtHelper from './jwt.helper.js';
import config from '../common/config.js';
import Brevo from '@getbrevo/brevo';


class EmailHelper {
    constructor() {
        this.brevoApiKey = "" //config.BREVO_API_KEY; // Ensure you have this in your environment variables
        if (!this.brevoApiKey) {
            throw new Error('Brevo API Key is missing in environment variables');
        }

        this.brevoClient = new Brevo.TransactionalEmailsApi();
        this.brevoClient.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, this.brevoApiKey);
    }

  /**
   * Sends an email with the specified parameters.
   *
   * @param {string} receiverEmail - The email address of the receiver.
   * @param {string} [subject] - The subject of the email. Optional.
   * @param {string} templateId - The ID of the email template.
   * @param {object} paramsObj - The parameters to be used in the email template.
   * @param {object} [dataObj={}] - Additional data for the email.
   * @param {string[]} [dataObj.bccReceiverEmails] - The email addresses to BCC. Optional.
   * @param {object} [dataObj.attachment] - The attachment for the email. Optional.
   * @returns {Promise<object>} A promise that resolves to an object indicating the execution status and data.
   */
    sendEmail(receiverEmail, subject = undefined, templateId, paramsObj, dataObj = {}) {
        return new Promise(async (resolve) => {
            try {
                dataObj.bccReceiverEmails = dataObj.bccReceiverEmails ? dataObj.bccReceiverEmails : undefined;
                dataObj.attachment = dataObj.attachment ? dataObj.attachment : undefined;
                dataObj.replyTo = dataObj.replyTo ? dataObj.replyTo : undefined;
                
                const emailData = {
                    sender: { name: 'Alphatopia', email: 'noreply@alphatopia.net' },
                    to: [{ email: receiverEmail }],
                    bcc: dataObj.bccReceiverEmails,
                    subject: subject,
                    templateId: templateId, // Replace with your actual template ID
                    params: paramsObj,
                    attachment: dataObj.attachment,
                    replyTo: dataObj.replyTo
                };
                const response = await this.brevoClient.sendTransacEmail(emailData);
                if (response.response?.statusCode == 201 || response.response?.statusCode == 200) {
                    console.log('Email sent successfully', response.body, response.response.statusCode);
                    resolve({ executed: 1, data: response.body });
                } else {
                    resolve({ executed: 0, data: {} });
                }
            } catch (err) {
                console.log("crash error ===>>>>", err);
                resolve({ executed: 0, data: {} });
            }
        });
    }
}

export default new EmailHelper();
