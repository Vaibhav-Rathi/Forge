import { Router } from 'express'
import {
    signupController,
    resetController,
    signinController,
    logoutController,
    registerVerifyController,
    registerCreateController,
    resetVerifyController,
    changePasswordController,
} from '../controller/authController.ts'
import {
    githubConnectController,
    githubCallbackController,
    githubDisconnectController,
    meController,
} from '../controller/githubController.ts'
import { auth } from '../middleware/auth.ts'
import { otpLimit, signinLimit } from '../middleware/rate-limit.ts'


const router = Router()

router.post('/signup', otpLimit, signupController)
router.post('/reset', otpLimit, resetController)
router.post('/signin', signinLimit, signinController)
router.post('/logout', logoutController)
router.post('/signup/register/verify', registerVerifyController)
router.post('/signup/register/create', registerCreateController)
router.post('/signup/reset/verify', resetVerifyController)
router.post('/signup/reset/change-password', changePasswordController)

router.get('/me', auth, meController)
router.get('/github', auth, githubConnectController)
router.get('/github/callback', auth, githubCallbackController)
router.post('/github/disconnect', auth, githubDisconnectController)

export default router
