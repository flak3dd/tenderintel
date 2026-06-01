-- TenderIntel AU - Database Schema
-- PostgreSQL 17 with pgvector

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  org_name TEXT NOT NULL,
  subscription_tier TEXT NOT NULL DEFAULT 'starter' CHECK (subscription_tier IN ('starter', 'professional', 'enterprise')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tenders table
CREATE TABLE IF NOT EXISTS tenders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  portal_id TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  agency TEXT NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('ACT', 'NSW', 'NT', 'QLD', 'SA', 'TAS', 'VIC', 'WA', 'FED')),
  value_min NUMERIC(15,2),
  value_max NUMERIC(15,2),
  publish_date DATE NOT NULL,
  close_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'awarded')),
  categories JSONB NOT NULL DEFAULT '[]',
  documents JSONB NOT NULL DEFAULT '[]',
  raw_url TEXT,
  embedding vector(1536),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS tenders_status_idx ON tenders(status);
CREATE INDEX IF NOT EXISTS tenders_state_idx ON tenders(state);
CREATE INDEX IF NOT EXISTS tenders_close_date_idx ON tenders(close_date);
CREATE INDEX IF NOT EXISTS tenders_categories_idx ON tenders USING GIN(categories);

-- Tender scores table
CREATE TABLE IF NOT EXISTS tender_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tender_id UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fit_score INTEGER NOT NULL CHECK (fit_score BETWEEN 0 AND 100),
  category_score INTEGER NOT NULL CHECK (category_score BETWEEN 0 AND 100),
  value_score INTEGER NOT NULL CHECK (value_score BETWEEN 0 AND 100),
  compliance_score INTEGER NOT NULL CHECK (compliance_score BETWEEN 0 AND 100),
  geo_score INTEGER NOT NULL CHECK (geo_score BETWEEN 0 AND 100),
  competitive_score INTEGER NOT NULL CHECK (competitive_score BETWEEN 0 AND 100),
  agency_score INTEGER NOT NULL CHECK (agency_score BETWEEN 0 AND 100),
  win_probability NUMERIC(5,2) CHECK (win_probability BETWEEN 0 AND 100),
  bid_recommendation TEXT NOT NULL CHECK (bid_recommendation IN ('bid', 'no_bid', 'maybe')),
  reasoning TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tender_id, user_id)
);

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  abn TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category_codes JSONB NOT NULL DEFAULT '[]',
  certifications JSONB NOT NULL DEFAULT '[]',
  pricing_data JSONB NOT NULL DEFAULT '{}',
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Capability profiles table
CREATE TABLE IF NOT EXISTS capability_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unspsc_categories JSONB NOT NULL DEFAULT '[]',
  certifications JSONB NOT NULL DEFAULT '[]',
  geo_regions JSONB NOT NULL DEFAULT '[]',
  min_contract_value NUMERIC(15,2),
  max_contract_value NUMERIC(15,2),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Bids table
CREATE TABLE IF NOT EXISTS bids (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tender_id UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'spotted' CHECK (stage IN ('spotted', 'qualifying', 'bidding', 'submitted', 'won', 'lost')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, tender_id)
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
