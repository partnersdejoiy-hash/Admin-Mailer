import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import foldersRouter from "./folders";
import messagesRouter from "./messages";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(foldersRouter);
router.use(messagesRouter);
router.use(adminRouter);

export default router;
