const express = require('express');
const controller = require('../controllers/applicationController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const schemas = require('../validators/applicationSchemas');

const router = express.Router();

// Every application route requires a logged-in user
router.use(protect);

router
  .route('/')
  .get(validate(schemas.listApplications), controller.listApplications)
  .post(validate(schemas.createApplication), controller.createApplication);

router
  .route('/:id')
  .get(validate(schemas.applicationId), controller.getApplication)
  .patch(validate(schemas.updateApplication), controller.updateApplication)
  .delete(validate(schemas.applicationId), controller.deleteApplication);

module.exports = router;
