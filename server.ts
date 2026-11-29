import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

type Difficulty = 'easy' | 'medium' | 'hard' | 'mixed';
type OptionKey = 'A' | 'B' | 'C' | 'D';

interface GeneratedQuestionItem {
  content: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: OptionKey;
  explanation: string;
}

const VALID_DIFFICULTIES = new Set<Difficulty>(['easy', 'medium', 'hard', 'mixed']);
const VALID_OPTION_KEYS = new Set<OptionKey>(['A', 'B', 'C', 'D']);

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Cơ bản (nhận biết, ghi nhớ khái niệm chính)',
  medium: 'Trung bình (thông hiểu, vận dụng ngắn)',
  hard: 'Nâng cao (vận dụng, phân tích, phân biệt chi tiết dễ nhầm)',
  mixed: 'Hỗn hợp (từ cơ bản đến nâng cao để ôn tập toàn diện)',
};

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeGeneratedQuestions(raw: unknown): GeneratedQuestionItem[] {
  if (!Array.isArray(raw)) return [];
  const results: GeneratedQuestionItem[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const content = sanitizeText(obj.content, 1000);
    const optionA = sanitizeText(obj.optionA, 400);
    const optionB = sanitizeText(obj.optionB, 400);
    const optionC = sanitizeText(obj.optionC, 400);
    const optionD = sanitizeText(obj.optionD, 400);
    const rawCorrect = sanitizeText(obj.correctAnswer, 4).toUpperCase() as OptionKey;
    const explanation = sanitizeText(obj.explanation, 1000);

    if (!content || !optionA || !optionB || !optionC || !optionD) continue;
    if (!VALID_OPTION_KEYS.has(rawCorrect)) continue;

    results.push({
      content,
      options: {
        A: optionA,
        B: optionB,
        C: optionC,
        D: optionD,
      },
      correctAnswer: rawCorrect,
      explanation,
    });
  }

  return results;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/ai/generate-questions', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const subjectName = sanitizeText(body.subjectName, 120);
      const topicName = sanitizeText(body.topicName, 160);
      const topicDescription = sanitizeText(body.topicDescription, 600);
      const notes = sanitizeText(body.notes, 4000);

      const rawCount = Number(body.count);
      const count = Number.isFinite(rawCount)
        ? Math.max(1, Math.min(12, Math.floor(rawCount)))
        : 5;

      const rawDifficulty = sanitizeText(body.difficulty, 16) as Difficulty;
      const difficulty: Difficulty = VALID_DIFFICULTIES.has(rawDifficulty)
        ? rawDifficulty
        : 'mixed';

      if (!topicName && !notes) {
        res.status(400).json({
          error: 'Vui lòng chọn chủ đề hoặc nhập nội dung kiến thức để AI tạo câu hỏi.',
        });
        return;
      }

      const ai = getGeminiClient();

      const promptParts = [
        `Hãy tạo đúng ${count} câu hỏi trắc nghiệm 4 lựa chọn (A, B, C, D) bằng tiếng Việt (hoặc giữ nguyên thuật ngữ/câu tiếng Anh nếu đây là môn Tiếng Anh).`,
        subjectName ? `Môn học: ${subjectName}` : '',
        topicName ? `Chủ đề: ${topicName}` : '',
        topicDescription ? `Mô tả chủ đề: ${topicDescription}` : '',
        `Mức độ câu hỏi: ${DIFFICULTY_LABELS[difficulty]}`,
        notes ? `Tài liệu / ghi chú trọng tâm từ học sinh:\n${notes}` : '',
        'Yêu cầu bắt buộc:',
        '- Mỗi câu hỏi chỉ có duy nhất 1 đáp án đúng trong 4 phương án A, B, C, D.',
        '- Các phương án nhiễu phải hợp lý, không quá hiển nhiên, không lặp lại nội dung giống nhau.',
        '- Phân bổ đáp án đúng tự nhiên giữa A, B, C, D.',
        '- Mỗi câu hỏi có phần giải thích ngắn gọn (1-2 câu), chính xác, dễ hiểu cho học sinh.',
        '- Không đánh tiền tố "A.", "B.", "C.", "D." vào nội dung của optionA/optionB/optionC/optionD.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptParts,
        config: {
          systemInstruction:
            'Bạn là giáo viên biên soạn đề trắc nghiệm chuẩn xác, rõ ràng, phù hợp học sinh Việt Nam. Luôn trả về JSON đúng cấu trúc yêu cầu.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                content: {
                  type: Type.STRING,
                  description: 'Nội dung câu hỏi trắc nghiệm ngắn gọn, rõ ràng.',
                },
                optionA: {
                  type: Type.STRING,
                  description: 'Nội dung đáp án A (không ghi chữ A. ở đầu).',
                },
                optionB: {
                  type: Type.STRING,
                  description: 'Nội dung đáp án B (không ghi chữ B. ở đầu).',
                },
                optionC: {
                  type: Type.STRING,
                  description: 'Nội dung đáp án C (không ghi chữ C. ở đầu).',
                },
                optionD: {
                  type: Type.STRING,
                  description: 'Nội dung đáp án D (không ghi chữ D. ở đầu).',
                },
                correctAnswer: {
                  type: Type.STRING,
                  description: 'Chữ cái đáp án đúng: A, B, C hoặc D.',
                },
                explanation: {
                  type: Type.STRING,
                  description: 'Giải thích ngắn gọn lý do chọn đáp án đúng.',
                },
              },
              required: [
                'content',
                'optionA',
                'optionB',
                'optionC',
                'optionD',
                'correctAnswer',
                'explanation',
              ],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: 'Phản hồi từ AI không đúng định dạng JSON. Vui lòng thử tạo lại.',
        });
        return;
      }

      const questions = normalizeGeneratedQuestions(parsed);
      if (questions.length === 0) {
        res.status(502).json({
          error: 'AI chưa tạo được câu hỏi hợp lệ. Hãy bổ sung thêm mô tả và thử lại.',
        });
        return;
      }

      res.json({ questions });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message === 'MISSING_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra khóa bí mật trong mục Settings > Secrets.',
        });
        return;
      }
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error:
            'GEMINI_API_KEY không hợp lệ hoặc không có quyền truy cập. Vui lòng kiểm tra lại trong Settings > Secrets.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error:
            'Hệ thống AI đang vượt giới hạn lượt gọi tạm thời. Vui lòng thử lại sau ít phút.',
        });
        return;
      }

      console.error('AI question generation error:', message);
      res.status(500).json({
        error: 'Không thể tạo câu hỏi bằng AI lúc này. Vui lòng thử lại sau.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
