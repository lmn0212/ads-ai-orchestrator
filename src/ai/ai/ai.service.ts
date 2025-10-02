import { Injectable } from '@nestjs/common';
import { LandingAnalysis, StrategyOutput } from '../../common/types/pipeline';
import { JSDOM } from 'jsdom';
import axios from 'axios';
import OpenAI from 'openai';
import { prompts } from '../../common/prompts/prompts';

@Injectable()
export class AiService {
  private client: OpenAI | null;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    this.client = apiKey ? new OpenAI({ apiKey }) : null;
  }

  async chat(userMessage: string): Promise<string> {
    if (!this.client) return '';
    try {
      const response = await this.client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'You are an expert Google Ads strategist with 10+ years of experience.',
          },
          { role: 'user', content: userMessage },
        ],
      });
      return response.choices[0]?.message?.content ?? '';
    } catch (e) {
      // Swallow AI errors to avoid breaking pipeline
      return '';
    }
  }

  async analyzeLandingPage(landingPageUrl: string): Promise<LandingAnalysis> {
    const html = await this.fetchHtml(landingPageUrl);
    const dom = new JSDOM(html || '');
    const document = dom.window.document;

    const getText = (selector: string): string[] =>
      Array.from(document.querySelectorAll(selector))
        .map((el) => el.textContent?.trim() || '')
        .filter(Boolean);

    const getAttr = (selector: string, attr: string): string[] =>
      Array.from(document.querySelectorAll(selector))
        .map((el) => (el as HTMLElement).getAttribute(attr) || '')
        .filter(Boolean);

    const bodyText = (document.body?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();

    // Optional AI enhancement
    let aiValueProps: string[] | undefined;
    let aiCtas: string[] | undefined;
    let aiTrust: string[] | undefined;
    let aiConvScore: number | undefined;
    let aiRecs: string[] | undefined;
    const aiResp = await this.chat(
      `Analyze this landing page for Google Ads optimization and return JSON only.\nURL: ${landingPageUrl}\nContent: ${bodyText}\n${prompts.landingPageAnalysis}`,
    );
    if (aiResp) {
      try {
        const match = aiResp.match(/```json[\s\S]*?```/i);
        const jsonStr = match ? match[0].replace(/```json|```/g, '') : aiResp;
        const parsed = JSON.parse(jsonStr.trim());
        aiValueProps = parsed.value_props || parsed.valueProps || undefined;
        aiCtas = parsed.ctas || undefined;
        aiTrust = parsed.trust_elements || parsed.trustSignals || undefined;
        aiConvScore = parsed.conversion_readiness ?? parsed.conversionReadiness;
        aiRecs =
          parsed.optimization_suggestions ||
          parsed.recommendations ||
          undefined;
      } catch {}
    }
    console.log('aiConvScore', aiConvScore);
    return {
      value_props: aiValueProps ?? bodyText.split('.').slice(0, 5),
      ctas: aiCtas ?? [...getText('a'), ...getText('button')].slice(0, 10),
      trust_elements:
        aiTrust ??
        [
          ...getAttr("img[alt*='logo' i]", 'alt'),
          ...getAttr("img[alt*='trust' i]", 'alt'),
        ].slice(0, 10),
      conversion_readiness: typeof aiConvScore === 'number' ? aiConvScore : 0.5,
      optimization_suggestions: aiRecs ?? [
        'Improve above-the-fold value proposition clarity',
        'Ensure clear primary CTA on mobile',
      ],
    };
  }
  async analyzeKeywords(prompt: string): Promise<string> {
    const keysAnswer = await this.chat(prompt);
    return keysAnswer;
  }
  private async fetchHtml(url: string): Promise<string> {
    const normalized = url.startsWith('http') ? url : `https://${url}`;
    try {
      const res = await axios.get(normalized, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
          Accept:
            'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        timeout: 15000,
        maxRedirects: 5,
        validateStatus: (s) => s >= 200 && s < 400,
      });
      return res.data as string;
    } catch (e) {
      return '';
    }
  }
}
