import { Router, type IRouter } from "express";
import adminRouter from "./admin";
import cartRouter from "./cart";
import healthRouter from "./health";
import menuRouter from "./menu";
import offersRouter from "./offers";
import paymentsRouter from "./payments";

const router: IRouter = Router();

router.use(healthRouter);
router.use(menuRouter);
router.use(offersRouter);
router.use(cartRouter);
router.use(paymentsRouter);
router.use(adminRouter);

export default router;
