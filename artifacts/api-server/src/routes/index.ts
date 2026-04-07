import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import foldersRouter from "./folders";
import messagesRouter from "./messages";
import labelsRouter from "./labels";
import domainsRouter from "./domains";
import templatesRouter from "./templates";
import logsRouter from "./logs";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(foldersRouter);
router.use(messagesRouter);
router.use(labelsRouter);
router.use(domainsRouter);
router.use(templatesRouter);
router.use(logsRouter);
router.use(adminRouter);

export default router;
