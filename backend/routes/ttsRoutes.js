import { Router } from 'express';
import { generateHybridNarration } from '../services/hybridTtsService.js';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { text, language } = req.body || {};
    const result = await generateHybridNarration(text, language);
    const filename = result.outputPath.split('/').pop();
    res.json({
      provider: result.provider,
      voiceName: result.voiceName || null,
      voiceId: result.voiceId || null,
      url: `/uploads/tts/${encodeURIComponent(filename)}`,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
