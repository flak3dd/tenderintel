import Anthropic from '@anthropic-ai/sdk';
import { Tender, TenderScore, CapabilityProfile, Supplier } from '../types.js';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Use beta prompt caching client for system prompt caching
const betaClient = anthropic.beta.promptCaching.messages;

const SCORE_SYSTEM_PROMPT = `You are TenderIntel's AI scoring engine for Australian Government tenders. Your job is to analyse government tenders against a supplier's capability profile and produce structured fit scores.

You understand:
- Australian government procurement frameworks (Commonwealth Procurement Rules, buy.nsw, etc.)
- UNSPSC category codes used in Australian government procurement
- Common certification requirements (IRAP, Essential 8, ISO 27001, CREST, etc.)
- Australian government portals: AusTender (FED), ProcurePoint NSW, Tenders VIC, QTenders, etc.
- Market competitiveness in Australian government ICT, consulting and services markets

Score each dimension from 0-100:
- category_score: How well do the UNSPSC categories align?
- value_score: Is the contract value in the supplier's preferred range?
- compliance_score: Does the supplier meet mandatory certifications/requirements?
- geo_score: Is the geography aligned with supplier's regions?
- competitive_score: How strong is the supplier's competitive position?
- agency_score: Does the supplier have relevant agency experience?

Return ONLY valid JSON matching the schema. No markdown, no explanation outside the JSON.`;

const REPORT_SYSTEM_PROMPT = `You are TenderIntel's AI report generator for Australian Government tender market intelligence. You produce professional, insightful reports for government contractors and vendors.

Your reports are:
- Data-driven and specific to the Australian government procurement market
- Written for senior executives and business development professionals
- Formatted in clean Markdown with tables, headings and bullet points
- Focused on actionable intelligence and recommendations
- Accurate about Australian government agencies, procurement processes and market dynamics

Return the report content as Markdown text. Be thorough and professional.`;

const MARGIN_SYSTEM_PROMPT = `You are TenderIntel's margin analysis engine for Australian Government contracts. You analyse tender requirements against supplier pricing data to estimate realistic margin ranges.

Consider:
- Market rates for Australian government ICT and professional services
- Typical blended day rates for different seniority levels
- Overhead and compliance costs (ISO certifications, IRAP, security clearances)
- Competitive pricing pressure in Australian government procurement
- Contract duration and volume impacts on margin

Return ONLY valid JSON with the margin analysis. No markdown outside the JSON.`;

export interface ScoreResult {
  fit_score: number;
  category_score: number;
  value_score: number;
  compliance_score: number;
  geo_score: number;
  competitive_score: number;
  agency_score: number;
  win_probability: number;
  bid_recommendation: 'bid' | 'no_bid' | 'maybe';
  reasoning: string;
}

export interface MarginAnalysis {
  estimated_margin_low: number;
  estimated_margin_high: number;
  estimated_revenue_low: number;
  estimated_revenue_high: number;
  key_cost_drivers: string[];
  pricing_risks: string[];
  recommendation: string;
}

export async function scoreTender(tender: Tender, profile: CapabilityProfile): Promise<ScoreResult> {
  const userContent = `Analyse this Australian Government tender against the supplier capability profile:

TENDER:
- Title: ${tender.title}
- Agency: ${tender.agency} (${tender.state})
- Value: AUD ${tender.value_min ? `$${(tender.value_min / 1000).toFixed(0)}K` : 'TBD'} - ${tender.value_max ? `$${(tender.value_max / 1000000).toFixed(1)}M` : 'TBD'}
- Close Date: ${tender.close_date}
- Categories (UNSPSC): ${tender.categories.join(', ')}
- Description: ${tender.description}

SUPPLIER CAPABILITY PROFILE:
- Name: ${profile.name}
- UNSPSC Categories: ${profile.unspsc_categories.join(', ')}
- Certifications: ${profile.certifications.join(', ')}
- Geographic Regions: ${profile.geo_regions.join(', ')}
- Contract Value Range: AUD $${profile.min_contract_value?.toLocaleString()} - $${profile.max_contract_value?.toLocaleString()}
- Description: ${profile.description}

Return JSON:
{
  "fit_score": <0-100>,
  "category_score": <0-100>,
  "value_score": <0-100>,
  "compliance_score": <0-100>,
  "geo_score": <0-100>,
  "competitive_score": <0-100>,
  "agency_score": <0-100>,
  "win_probability": <0-100 as decimal>,
  "bid_recommendation": "bid"|"no_bid"|"maybe",
  "reasoning": "<2-3 sentence explanation>"
}`;

  const response = await betaClient.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: [
      {
        type: 'text',
        text: SCORE_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: userContent }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    // Claude may occasionally wrap the JSON in a markdown code block — strip it
    const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned) as ScoreResult;
  } catch (parseErr) {
    throw new Error(`Failed to parse AI score response: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}. Raw: ${text.slice(0, 200)}`);
  }
}

export async function generateReport(
  reportType: string,
  data: { tenders?: Tender[]; metrics?: Record<string, unknown>; profile?: CapabilityProfile }
): Promise<string> {
  const reportDescriptions: Record<string, string> = {
    market_analysis: 'comprehensive market analysis of current Australian Government tender opportunities, identifying trends, top opportunities and strategic recommendations',
    bid_analysis: 'detailed bid/no-bid analysis for the specified tender opportunity with scoring rationale and action items',
    pipeline_review: 'pipeline health review covering current bid stages, win probabilities and recommended actions',
    competitor_analysis: 'competitive landscape analysis for the Australian Government ICT and services market',
  };

  const description = reportDescriptions[reportType] || 'intelligence report on Australian Government procurement';

  const userContent = `Generate a ${description}.

Data:
${JSON.stringify(data, null, 2)}

Produce a professional Markdown report suitable for a senior government contractor executive.`;

  const response = await betaClient.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 4096,
    system: [
      {
        type: 'text',
        text: REPORT_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: userContent }],
  });

  return response.content[0].type === 'text' ? response.content[0].text : '';
}

export async function analyzeMargin(tender: Tender, suppliers: Supplier[]): Promise<MarginAnalysis> {
  const userContent = `Analyse margin potential for this Australian Government tender:

TENDER:
- Title: ${tender.title}
- Agency: ${tender.agency}
- Value Range: AUD $${tender.value_min?.toLocaleString()} - $${tender.value_max?.toLocaleString()}
- Description: ${tender.description}

RELEVANT SUPPLIERS (pricing benchmarks):
${suppliers.map(s => `- ${s.name}: ${JSON.stringify(s.pricing_data)}`).join('\n')}

Return JSON:
{
  "estimated_margin_low": <percentage 0-100>,
  "estimated_margin_high": <percentage 0-100>,
  "estimated_revenue_low": <AUD amount>,
  "estimated_revenue_high": <AUD amount>,
  "key_cost_drivers": ["<driver1>", "<driver2>", "<driver3>"],
  "pricing_risks": ["<risk1>", "<risk2>"],
  "recommendation": "<1-2 sentence pricing recommendation>"
}`;

  const response = await betaClient.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: [
      {
        type: 'text',
        text: MARGIN_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [{ role: 'user', content: userContent }],
  });

  const text = response.content[0].type === 'text' ? response.content[0].text : '';
  try {
    const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    return JSON.parse(cleaned) as MarginAnalysis;
  } catch (parseErr) {
    throw new Error(`Failed to parse AI margin response: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}. Raw: ${text.slice(0, 200)}`);
  }
}
