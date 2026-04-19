import { Router } from 'express';
import retrieveUser from './retrieve_user';
import stats from './stats';
import decline from './decline';
import accept from './accept';
import newUser from './new_user';
import events from './events';
import lobby from './lobby';

const router = Router();

router
  .use('/', retrieveUser)
  .use('/', stats)
  .use('/', newUser)
  .use('/', events)
  .use('/', accept)
  .use('/', decline)
  .use('/', lobby);

export default router;
