-- Forensic Evidence Store schema (SQLite)
-- Project: Forensic-Ready Deep Learning Framework for Attack Detection and Root-Cause Analysis
-- Status: FINAL. System of record for framework-generated evidence.
-- NOTE: evidence_hash / chain_of_custody are CONSTRUCTED by the framework for internal integrity,
--       NOT a claim of legal forensic admissibility.

PRAGMA foreign_keys = ON;

-- One row per generated evidence record (docs/evidence_schema.md)
CREATE TABLE IF NOT EXISTS evidence (
    evidence_id         TEXT PRIMARY KEY,
    source_dataset      TEXT NOT NULL,
    source_row_id       INTEGER NOT NULL,
    timestamp           TEXT NOT NULL,          -- OBSERVED flow start time
    source_ip           TEXT,
    destination_ip      TEXT,
    source_port         INTEGER,
    destination_port    INTEGER,
    protocol            TEXT,
    detected_attack     TEXT,                    -- OBSERVED Attack label (surrogate)
    predicted_class     TEXT NOT NULL,           -- CONSTRUCTED model output
    confidence          REAL,                    -- CONSTRUCTED
    model_version       TEXT NOT NULL,           -- CONSTRUCTED provenance
    feature_reference   TEXT,                    -- CONSTRUCTED hash/indices
    evidence_hash       TEXT NOT NULL,           -- CONSTRUCTED SHA-256 of canonical flow
    previous_evidence_hash TEXT,                -- CONSTRUCTED chain link (NULL for first)
    detection_reference TEXT,                    -- CONSTRUCTED link to detection run
    incident_id         TEXT,                    -- set by correlation
    collection_timestamp TEXT NOT NULL,          -- CONSTRUCTED pipeline time
    provenance          TEXT,                    -- JSON: dataset,row_id,model_version,generator
    raw_reference       TEXT,                    -- pointer to stored canonical flow
    chain_of_custody    TEXT,                    -- JSON internal linkage chain
    FOREIGN KEY (incident_id) REFERENCES incidents(incident_id),
    FOREIGN KEY (previous_evidence_hash) REFERENCES evidence(evidence_hash)
);

CREATE INDEX IF NOT EXISTS idx_evidence_incident ON evidence(incident_id);
CREATE INDEX IF NOT EXISTS idx_evidence_src_dst ON evidence(source_ip, destination_ip);
CREATE INDEX IF NOT EXISTS idx_evidence_time ON evidence(timestamp);

-- Correlated incidents (docs/correlation_algorithm.md)
CREATE TABLE IF NOT EXISTS incidents (
    incident_id      TEXT PRIMARY KEY,
    member_evidence  TEXT,        -- JSON list of evidence_id
    start_time       TEXT,
    end_time         TEXT,
    attack_types     TEXT,        -- JSON list
    correlated_keys  TEXT,        -- JSON: which keys formed the incident
    created_at       TEXT
);

-- Ordered timeline per incident (docs/timeline_algorithm.md)
CREATE TABLE IF NOT EXISTS timelines (
    incident_id    TEXT NOT NULL,
    seq            INTEGER NOT NULL,
    evidence_id    TEXT NOT NULL,
    timestamp      TEXT NOT NULL,
    attack_type    TEXT,
    source_ip      TEXT,
    destination_ip TEXT,
    mitre_technique TEXT,        -- mapped where justified; 'UNKNOWN' otherwise
    PRIMARY KEY (incident_id, seq),
    FOREIGN KEY (incident_id) REFERENCES incidents(incident_id),
    FOREIGN KEY (evidence_id) REFERENCES evidence(evidence_id)
);

-- System-Inferred Root Cause (docs/rca_algorithm.md)
CREATE TABLE IF NOT EXISTS rca (
    incident_id        TEXT PRIMARY KEY,
    initial_event_evidence_id TEXT,   -- Level 1 observed
    initial_attack_vector TEXT,       -- Level 3 inferred (MITRE family)
    affected_asset     TEXT,          -- Level 1/2
    attack_progression TEXT,          -- JSON ordered evidence_ids
    contributing_features TEXT,       -- JSON (Level 3)
    supporting_evidence_ids TEXT,     -- JSON (Level 1)
    confidence         REAL,
    uncertainty        TEXT,          -- explicit UNKNOWN fields
    rc_type            TEXT DEFAULT 'SI-RC',  -- System-Inferred, NOT ground truth
    FOREIGN KEY (incident_id) REFERENCES incidents(incident_id)
);

-- Model provenance registry
CREATE TABLE IF NOT EXISTS models (
    model_version   TEXT PRIMARY KEY,
    dataset         TEXT,
    architecture    TEXT,
    feature_hash    TEXT,
    split_hash      TEXT,
    seed            INTEGER,
    created_at      TEXT
);
