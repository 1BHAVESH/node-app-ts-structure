import StoreProcedure from '../../common/mySqlStoreProcedure.js';
import ProcedureCaller from '../../core/procedure.caller.js';
import firebase from '../../firebase/firebase.js'
class NotificationService{
    static async sendNotication(deviceToken, dataObj){
     try {
       const messagePayload = {
         token: deviceToken,
         data: dataObj, 
         notification: {
           title: dataObj.title,
           body: dataObj.body,
         },  
       };
        const { response, error } =
           await NotificationService.sendNotificationToDevice(messagePayload);
 
         console.log("Response==>", response);
         console.log("Error==>", error);
 
         if (response) {
           await NotificationService.saveSentNotification(dataObj);
           return {executed : 1, data:{}}
         } 
     } catch (error) {
      console.log("Error in sendNotication:", error);
      return {executed : 0, data:{}};
     }


    }

    static async sendNotificationToDevice(messagePayload) {
        try {
            const response = await firebase.messaging().send(messagePayload);
            console.log("Successfully sent Android message:", response);
            return { response, error: null }; // Return response
        } catch (error) {
            console.log("Error sending Android message:", error);
            return { response: null, error }; // Return error
        }
    }

    static async saveSentNotification(dataObj) {
      try {
        const {title, body, notificationType, senderUserId, referenceId, receiverUserId } = dataObj;
        const params = [title, body, notificationType, senderUserId, referenceId, receiverUserId,dataObj];
        const notificationDetails = await ProcedureCaller.callProcedure(StoreProcedure.saveUserNotification, params);
        console.log("Notification saved successfully:", notificationDetails);
        return {executed : 1, data:{}}
      } catch (error) {
        console.log("Error in saveSentNotification:", error);
        return {executed : 0, data:{}}
      }
    }

}

export default NotificationService;

// Replace the device token below with one generated from a device registered to the same Firebase project as your backend's service account.
// NotificationService.sendNotication("drKMvk6nQ_GC9XbhHH_w2y:APA91bG7r0vmP46jlDT0iJQctZx46pP4YKvbM0WXFYC3nmbNFpaTb080-qMXnDO5LytCcky154NefGglOo2e-nF27MUnNX9tIuYYX1dJrR15hVk6-x4MEBI", {
//   title: "Admin",
//   notificationType: "1",
//   body: "Your message here",
//   mappedUserType: "user",
//   priority: "high",
// });