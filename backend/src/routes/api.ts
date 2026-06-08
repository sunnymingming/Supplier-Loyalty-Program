import { Router } from "express";
import * as supplierController from "../controllers/supplierController";
import * as stellarController from "../controllers/stellarController";
import * as analyticsController from "../controllers/analyticsController";


const router = Router();

router.get("/suppliers", supplierController.getSuppliers);
router.get("/supplier/profile", supplierController.getSupplierProfile);
router.get("/analytics/summary", analyticsController.getAnalyticsSummary);
router.get("/analytics/trends", analyticsController.getPerformanceTrends);
router.post("/reward/prepare", stellarController.prepareRewardTx);
router.post("/reward/welcome", stellarController.issueWelcomeReward);

router.post("/redeem/prepare", stellarController.prepareRedeemTx);
router.post("/trustline/prepare", stellarController.prepareTrustlineTx);

export default router;
