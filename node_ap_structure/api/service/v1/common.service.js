import  StoreProcedure  from "../../common/mySqlStoreProcedure.js";
import  ProcedureCaller  from "../../core/procedure.caller.js";
import BuchketHelper from "../../helper/bucket.helper.js";
import localizeString from "../../localization/localize.string.js";
import { validate } from "node-cron";
// import ffmpegPath from 'ffmpeg-static';
// import { exec, spawn } from 'child_process';
import { executeQueryWithReturn } from '../../common/database.js';
import appConstants from '../../common/appConstants.js';
import config from '../../common/config.js';

class CommonService {
    /**
     * Save log to the database
     * @param {string} url - The URL of the request
     * @param {string} header - The headers of the request
     * @param {string} reqBody - The body of the request
     * @param {string} resBody - The body of the response
     */
    static async saveLog(url, header, reqBody, resBody) {
        try {
            const params = [url, header, reqBody, resBody];
            await ProcedureCaller.callProcedure(StoreProcedure.apiSyncLog, params);
        } catch (error) {
            console.error("Error saving log:", error);
        }
    }

    static async uploadMedia(req, res) {
		try {
			let bucketDetail = await BuchketHelper.uploadMedia(req, res);
			console.log("bucketDetail ===>", bucketDetail);
			if (bucketDetail.executed == 1) {
                bucketDetail.data.Location = appConstants.S3_BASE_URL + bucketDetail.data.key;
				res.json({
					status: 200,
					message: localizeString.localize(
						"COMMAN_SUCCESS_MSG",
						req.headers["local_language"]
					),
					data: bucketDetail.data,
				});
			} else {
				res.json({
					status: 400,
					message: localizeString.localize(
						"FAILED",
						req.headers["local_language"]
					),
					data: {},
				});
			}
		} catch (err) {
			console.log("err ==>>", err);
			res.json({
				status: 400,
				message: localizeString.localize(
					"FAILED",
					req.headers["local_language"]
				),
				data: {},
			});
		}
	}
    static async createMultiplePresignUrl(req, res) {
		try {
            let mediaCredentials = req.body.mediaCredentials ? req.body.mediaCredentials : [];
            let allMediaUrl = mediaCredentials.map(async(mediaCv,mediaIndex) => {
                mediaCv.count= mediaIndex;
			    let bucketDetail = await BuchketHelper.createPresignUrl(mediaCv);
                if(bucketDetail.executed == 0){
                    return {};
                }

                let mediaUrlDetail = bucketDetail.data;
                let presignQuery = `insert into PresignUrl(presignUrl,linkUrl,sourceType, userId) values(?,?,?,?);`;
                let param = [
                    mediaUrlDetail?.presignUrl ?? "",
                    mediaUrlDetail?.linkUrl ?? "",
                    mediaCv.sourceType || "other",
                    req.decoded?.userId ?? 0
                ]
                const result = await executeQueryWithReturn(presignQuery, param);            
                if(result.affectedRows == 1){
                    console.log(result);
                    mediaUrlDetail.id = result.insertId;
                    return mediaUrlDetail;
                }else{
                    mediaUrlDetail.id = 0;
                    return mediaUrlDetail;
                }        
            })    
            
            let mediaUrls = await Promise.all(allMediaUrl);
            console.log(mediaUrls);

            res.json({
                status: 200,
                message: localizeString.localize(
                    "COMMAN_SUCCESS_MSG",
                    req.headers["local_language"]
                ),
                data: mediaUrls,
            });
		} catch (err) {
			console.log("err ==>>", err);
			res.json({
				status: 400,
				message: localizeString.localize(
					"FAILED",
					req.headers["local_language"]
				),
				data: [],
			});
		}
	}
    static async changePresignUploadStatus(req, res) {
		try {
            let params = [req.body.id];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.changePresignUploadStatus, params);
            if (result[0][0].res == 0) {
    			return res.json({
    				status: 400,
    				message: localizeString.localize(
    					"FAILED",
    					req.headers["local_language"]
    				),
    				data: {},
    			});
            }
            return res.json({
				status: 200,
				message: localizeString.localize(
					"COMMON_SUCCESS_MSG",
					req.headers["local_language"]
				),
				data: {},
			});
		} catch (err) {
			console.log("err ==>>", err);
			res.json({
				status: 400,
				message: localizeString.localize(
					"FAILED",
					req.headers["local_language"]
				),
				data: [],
			});
		}
	}
    static async generateThumbnailFromVideo(payloadObj){
        try{
            if(!payloadObj?.videoPath){
                return ({executed: 0, data: {}}); 
            }
            return new Promise((resolve) => {
                exec(`"${ffmpegPath}" -i "${payloadObj.videoPath}" -hide_banner`, (err, stdout, stderr) => {
                    const output = stderr.toString();
                    const resolutionMatch = output.match(/, (\d{2,5})x(\d{2,5})/);
    
                    if (resolutionMatch) {
                        const width = parseInt(resolutionMatch[1]);
                        const height = parseInt(resolutionMatch[2]);
    
                        const orientation = height > width ? 'portrait' : 'landscape';
                        console.log(`Video orientation: ${orientation} (${width}x${height})`);
    
                        const size = orientation === 'portrait' ? '720x1280' : '1280x720';
    
                        // ✨ Use spawn to pipe the image to buffer
                        const ffmpeg = spawn(ffmpegPath, [
                            '-ss', '00:00:02',
                            '-i', payloadObj.videoPath,
                            '-frames:v', '1',
                            '-s', size,
                            '-f', 'image2',
                            'pipe:1'
                        ]);
    
                        let chunks = [];
    
                        ffmpeg.stdout.on('data', (chunk) => {
                          chunks.push(chunk);
                        });
    
                        ffmpeg.stdout.on('end', async() => {
                            const imageBuffer = Buffer.concat(chunks);
                            console.log('✅ Thumbnail buffer created. Size:', imageBuffer.length);
    
                            // // Optional: Save buffer to disk for testing
                            // fs.writeFileSync('thumbnail-buffered111.jpg', imageBuffer); // output pic thumbnail
    
                            // // You can now send this buffer via API, upload to S3, etc.
                            let fileName = `thumbnail_${new Date().getTime()}.jpg`;
                            let mimetype = "image/jpg"
                            let mediaUpload =  await BuchketHelper.uploadBufferMedia(imageBuffer, "PostThumbnail",fileName,mimetype);
                            // console.log("mediaUpload ====>>>",mediaUpload)
                            if(mediaUpload.executed == 0){
                                return resolve({executed: 0, data : {}})
                            }
                            return resolve({executed: 1, data : mediaUpload.data})
    
                        });
    
                        ffmpeg.stderr.on('data', (data) => {
                            // Optionally log debug output
                            // console.error(data.toString());
                        });
    
                        ffmpeg.on('error', (err) => {
                            console.error('FFmpeg error:', err.message);
                            return resolve({executed: 0, data: err.message})
                        });
    
                        ffmpeg.on('close', (code) => {
                            if (code !== 0) {
                                console.error(`FFmpeg exited with code ${code}`);
                                return resolve({executed: 0, data: {}})
                            }
                        });
                        
                    } else {
                        console.log('Resolution not found');
                        return resolve({executed: 0, data: {}})
                    }
                });
            }) 
        }catch(err){
            return ({executed: 0, data: err.message})
        }
    }
	static async updateDeviceToken(req,res){
		try {
			const { 
				deviceToken, 
				platform = '', 
				osVersion = '',
				appVersion = '',
				deviceId = ''
			} = req.body;
			const { userId, userType } = req.decoded;
			const params = [
				userId,
				userType,
				deviceToken,
				platform,
				deviceId,
				osVersion,
				appVersion
			];
			if(validate.fieldValidation(deviceToken)){
				return res.json({ status: 400, data: {}, message: localizeString.localize("DEVICE_TOKEN_REQUIRED", req.headers["language"]) });
			}
			const deviceInfo = await ProcedureCaller.callProcedure(StoreProcedure.updateDeviceToken, params);
			return res.json({ status: 200, data: deviceInfo[0][0], message: localizeString.localize("DEVICE_TOKEN_UPDATED", req.headers["language"]) });
		} catch (error) {
			
		}
	}

	static formatNumber(num, decimals = 2,isUpperCase = false) {
		if (num === null || num === undefined) return "";
		if (num < 1000) return num.toString();

		const units =  isUpperCase ? ["", "K", "M", "B", "T", "P"] : ["", "k", "m", "b", "t", "p"];
		let unitIndex = 0;

		while (num >= 1000 && unitIndex < units.length - 1) {
			num /= 1000;
			unitIndex++;
		}

		return `${num.toFixed(decimals)}${units[unitIndex]}`;
	}
    static currencyConverter(amount, exchangeValue = 1){
        if(!amount){
            return 0;
        }
        return amount * exchangeValue;    
    }
    static splitByCommaSepratedStr(str, limit = 5000) {
        const result = [];
        let start = 0;
      
        while (start < str.length) {
          // Find next cut point (limit from current start)
          let end = start + limit;
      
          // Agar remaining part already chhota hai
          if (end >= str.length) {
            result.push(str.slice(start));
            break;
          }
      
          // Try to find last comma before the limit
          let lastComma = str.lastIndexOf(',', end);
      
          // Safety check: if no comma found (should not happen)
          if (lastComma <= start) lastComma = end;
      
          // Slice part till that comma
          const chunk = str.slice(start, lastComma);
          result.push(chunk);
      
          // Move start after that comma
          start = lastComma + 1;
        }
      
        return result;
    }
}

export default CommonService;