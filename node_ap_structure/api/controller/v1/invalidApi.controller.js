class InvalidAPIController {
    static async getInvalidAPI(req, res) {
        try {
            res.send("Invalid API Endpoint");
        } catch (error) {
            throw new Error(error.message);
        }
    }
}

export default InvalidAPIController;