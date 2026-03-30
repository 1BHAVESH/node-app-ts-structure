import StoreProcedure from "../../common/mySqlStoreProcedure.js";
import ProcedureCaller from "../../core/procedure.caller.js";
import CommonError from "../../error.handler/common.error.js";
import LocalizationKeys from "../../localization/localization.keys.js";
import appConstants from "../../common/appConstants.js";

class BlogService {
    static async getBlogList(request, response) {
        try {
            let pageIndex = request.body.pageIndex ?? 1;
            let pageSize = request.body.pageSize ?? 10;
            const params = [(pageIndex- 1) * pageSize, pageSize];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.getBlogList, params);
            if(result[0].length == 0){
                throw new CommonError({status: 200, key: LocalizationKeys.DATA_NOT_FOUND, language: request.headers["language"],data: {}});
            }
            let totalRecords = result[1][0].totalRecords ?? 0;
            let totalPages = 0;
            if((totalRecords%pageSize) == 0){
                totalPages = totalRecords/pageSize;
            }else{
                totalPages = Math.ceil(totalRecords / pageSize);
            }
            let blogList = result[0];
            blogList.forEach(blog => {
                blog.image = blog.image?.length > 3 ? appConstants.S3_BASE_URL + blog.image : "";
            });
            let dataObj = {
                blogList: blogList,
                totalRecords: totalRecords,
                pageIndex: pageIndex,
                pageSize: pageSize,
                totalPages: totalPages
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: dataObj});
        } catch (error) {
            throw error;
        }
    }
    static async createBlog(request, response) {
        try {
            const params = [request.body.title ?? "", request.body.image ?? "", request.body.description ?? "", request.body.content ?? "" , request.body.isActive ?? 1 ];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.createBlog, params);
            if(result[0].length == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: result[0][0]});
        } catch (error) {
            throw error;
        }
    }
    static async updateBlogById(request, response) {
        try {
            const params = [request.body.blogId, request.body.title ?? "", request.body.description ?? "", request.body.content ?? "", request.body.image ?? "", request.body.isActive ?? 1 ];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.updateBlogById, params);
            if(result[0][0].res == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: result[1][0]});
        } catch (error) {
            throw error;
        }
    }
    static async deleteBlogById(request, response) {
        try {
            const params = [request.body.blogId];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.deleteBlogById, params);
            if(result[0][0].res == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: {}});
        } catch (error) {
            throw error;
        }
    }
    static async activeInactiveBlog(request, response) {
        try {
            const params = [request.body.blogId, request.body.isActive];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.activeInactiveBlog, params);
            if(result[0][0].res == 0){
                throw new CommonError({status: 200, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: {}});
        } catch (error) {
            throw error;
        }
    }
    static async getBlogListByUser(request, response) {
        try {
            let pageIndex = request.body.pageIndex ?? 1;
            let pageSize = request.body.pageSize ?? 10;
            const params = [(pageIndex- 1) * pageSize, pageSize];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.getBlogListByUser, params);
            if(result[0].length == 0){
                throw new CommonError({status: 200, key: LocalizationKeys.DATA_NOT_FOUND, language: request.headers["language"],data: {}});
            }
            let totalRecords = result[1][0].totalRecords ?? 0;
            let totalPages = 0;
            if((totalRecords%pageSize) == 0){
                totalPages = totalRecords/pageSize;
            }else{
                totalPages = Math.ceil(totalRecords / pageSize);
            }
            let blogList = result[0];
            blogList.forEach(blog => {
                blog.image = blog.image?.length > 3 ? appConstants.S3_BASE_URL + blog.image : "";
            });
            let dataObj = {
                blogList: blogList,
                totalRecords: totalRecords,
                pageIndex: pageIndex,
                pageSize: pageSize,
                totalPages: totalPages
            }
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: dataObj});
        } catch (error) {
            throw error;
        }
    }
    static async getBlogDetailByUser(request, response) {
        try {
            const params = [request.body.blogId];
            const result = await ProcedureCaller.callProcedure(StoreProcedure.getBlogDetailByUser, params);
            if(result[0].length == 0){
                throw new CommonError({status: 400, key: LocalizationKeys.FAILED, language: request.headers["language"],data: {}});
            }
            let blogDetail = result[0][0];
            blogDetail.image = blogDetail.image?.length > 3 ? appConstants.S3_BASE_URL + blogDetail.image : "";
            throw new CommonError({status: 200, key: LocalizationKeys.COMMAN_SUCCESS_MSG, language: request.headers["language"],data: blogDetail});
        } catch (error) {
            throw error;
        }
    }
}

export default BlogService;