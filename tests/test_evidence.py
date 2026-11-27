#!/usr/bin/env python3
"""Validation tests for forensic evidence generation and storage."""
from __future__ import annotations
import hashlib
import json
import sqlite3
import tempfile
from pathlib import Path
import pytest

import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from src.forensics.evidence_generator import (
    EvidenceRecord,
    EvidenceGenerator,
    EvidenceStore,
    build_model_version,
    EVIDENCE_DB_PATH,
)


@pytest.fixture(autouse=True)
def isolated_raw_flows(monkeypatch, tmp_path):
    """Keep test evidence IDs from overwriting the historical pilot payloads."""
    monkeypatch.setattr("src.forensics.evidence_generator.RAWFLOWS_DIR", tmp_path / "rawflows")


class TestEvidenceGenerator:
    """Test evidence generation with provenance tracking."""
    
    def setup_method(self):
        self.generator = EvidenceGenerator(
            model_version="test-cicids2017-1dcnn-abc123-seed42",
            source_dataset="CIC-IDS2017",
        )
    
    def test_generate_evidence_id_format(self):
        record = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={"test": "data"},
        )
        assert record.evidence_id == "EVT-000001"
    
    def test_evidence_id_sequence(self):
        r1 = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={},
        )
        r2 = self.generator.generate(
            source_row_id=1, timestamp="2017-07-04T10:32:01",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.90, raw_flow_data={},
        )
        assert r1.evidence_id == "EVT-000001"
        assert r2.evidence_id == "EVT-000002"
    
    def test_binary_ground_truth_construction(self):
        r1 = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="BENIGN",
            confidence=0.99, raw_flow_data={},
        )
        assert r1.binary_ground_truth == 0
        
        r2 = self.generator.generate(
            source_row_id=1, timestamp="2017-07-04T10:32:01",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=22, protocol="TCP",
            observed_label="SSH-Patator", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={},
        )
        assert r2.binary_ground_truth == 1
    
    def test_hash_reproducibility(self):
        raw_data = {"source_port": 12345, "destination_port": 80, "protocol": "TCP"}
        
        r1 = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data=raw_data,
        )
        
        gen2 = EvidenceGenerator(
            model_version="test-cicids2017-1dcnn-abc123-seed42",
            source_dataset="CIC-IDS2017",
        )
        r2 = gen2.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data=raw_data,
        )
        
        assert r1.evidence_hash == r2.evidence_hash
    
    def test_hash_tamper_detection(self):
        r1 = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={"data": "original"},
        )
        
        r2 = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={"data": "tampered"},
        )
        
        assert r1.evidence_hash != r2.evidence_hash
    
    def test_provenance_fields(self):
        record = self.generator.generate(
            source_row_id=42, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={},
        )
        
        assert record.provenance["dataset"] == "CIC-IDS2017"
        assert record.provenance["row_id"] == 42
        assert record.provenance["generator"] == "framework"
        assert record.model_version == "test-cicids2017-1dcnn-abc123-seed42"
    
    def test_chain_of_custody(self):
        r1 = self.generator.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={},
        )
        
        r2 = self.generator.generate(
            source_row_id=1, timestamp="2017-07-04T10:32:01",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.90, raw_flow_data={},
        )
        
        assert r1.previous_evidence_hash is None
        assert r1.chain_of_custody["previous_hash"] is None
        assert r2.previous_evidence_hash == r1.evidence_hash
        assert r2.chain_of_custody["previous_hash"] == r1.evidence_hash


class TestEvidenceStore:
    """Test SQLite evidence storage."""
    
    def setup_method(self):
        import tempfile
        self.temp_dir = tempfile.mkdtemp()
        self.temp_db = Path(self.temp_dir) / "test.db"
        self.store = EvidenceStore(self.temp_db)
    
    def teardown_method(self):
        import shutil
        shutil.rmtree(self.temp_dir, ignore_errors=True)
    
    def test_insert_and_retrieve(self):
        gen = EvidenceGenerator(model_version="test-version")
        record = gen.generate(
            source_row_id=0, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="BENIGN", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={},
        )
        
        self.store.insert(record)
        
        retrieved = self.store.get_by_id(record.evidence_id)
        assert retrieved is not None
        assert retrieved["evidence_id"] == record.evidence_id
        assert retrieved["source_row_id"] == 0
        assert retrieved["model_version"] == "test-version"
    
    def test_search_by_ip(self):
        gen = EvidenceGenerator(model_version="test-version")
        
        for i, ip in enumerate(["192.168.1.1", "192.168.1.2", "10.0.0.1"]):
            record = gen.generate(
                source_row_id=i, timestamp=f"2017-07-04T10:32:0{i}",
                source_ip=ip, destination_ip="10.0.0.1",
                source_port=12345, destination_port=80, protocol="TCP",
                observed_label="BENIGN", predicted_class="ATTACK",
                confidence=0.95, raw_flow_data={},
            )
            self.store.insert(record)
        
        results = self.store.search_by_ip(source_ip="192.168.1.1")
        assert len(results) == 1
    
    def test_search_by_timestamp(self):
        gen = EvidenceGenerator(model_version="test-version")
        
        for i in range(5):
            record = gen.generate(
                source_row_id=i, timestamp=f"2017-07-04T10:3{i}:00",
                source_ip="192.168.1.1", destination_ip="10.0.0.1",
                source_port=12345, destination_port=80, protocol="TCP",
                observed_label="BENIGN", predicted_class="ATTACK",
                confidence=0.95, raw_flow_data={},
            )
            self.store.insert(record)
        
        results = self.store.search_by_timestamp(
            start="2017-07-04T10:31:00",
            end="2017-07-04T10:33:00",
        )
        assert len(results) == 3
    
    def test_search_by_predicted_class(self):
        gen = EvidenceGenerator(model_version="test-version")
        
        for i in range(3):
            record = gen.generate(
                source_row_id=i, timestamp=f"2017-07-04T10:32:0{i}",
                source_ip="192.168.1.1", destination_ip="10.0.0.1",
                source_port=12345, destination_port=80, protocol="TCP",
                observed_label="BENIGN", predicted_class="ATTACK",
                confidence=0.95, raw_flow_data={},
            )
            self.store.insert(record)
        
        attacks = self.store.search_by_predicted_class("ATTACK")
        assert len(attacks) == 3
    
    def test_count(self):
        gen = EvidenceGenerator(model_version="test-version")
        
        for i in range(5):
            record = gen.generate(
                source_row_id=i, timestamp=f"2017-07-04T10:32:0{i}",
                source_ip="192.168.1.1", destination_ip="10.0.0.1",
                source_port=12345, destination_port=80, protocol="TCP",
                observed_label="BENIGN", predicted_class="ATTACK",
                confidence=0.95, raw_flow_data={},
            )
            self.store.insert(record)
        
        assert self.store.count() == 5
    
    def test_consistency_insert_retrieve(self):
        gen = EvidenceGenerator(model_version="test-version")
        record = gen.generate(
            source_row_id=42, timestamp="2017-07-04T10:32:00",
            source_ip="192.168.1.1", destination_ip="10.0.0.1",
            source_port=12345, destination_port=80, protocol="TCP",
            observed_label="SSH-Patator", predicted_class="ATTACK",
            confidence=0.95, raw_flow_data={"key": "value"},
        )
        
        self.store.insert(record)
        retrieved = self.store.get_by_id(record.evidence_id)
        
        assert retrieved["source_row_id"] == record.source_row_id
        assert retrieved["source_ip"] == record.source_ip
        assert abs(retrieved["confidence"] - record.confidence) < 1e-6
        assert retrieved["evidence_hash"] == record.evidence_hash


class TestBuildModelVersion:
    def test_format(self):
        v = build_model_version("cicids2017", "1dcnn", "abc123def456", 42)
        assert v == "cicids2017-1dcnn-abc123de-seed42"
    
    def test_deterministic(self):
        v1 = build_model_version("cicids2017", "1dcnn", "abc123def456", 42)
        v2 = build_model_version("cicids2017", "1dcnn", "abc123def456", 42)
        assert v1 == v2
