import { Router, type IRouter } from "express";
import healthRouter from "./health";
import pairingsRouter from "./pairings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(pairingsRouter);

export default router;
