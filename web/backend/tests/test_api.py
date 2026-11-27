"""Tests for FastAPI endpoints."""
import pytest
import sys
from pathlib import Path

# Add project root
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient
from web.backend.main import app

client = TestClient(app)


class TestSummaryEndpoint:
    def test_summary_returns_200(self):
        r = client.get("/api/summary")
        assert r.status_code == 200

    def test_summary_has_required_fields(self):
        r = client.get("/api/summary")
        data = r.json()
        assert "model_status" in data
        assert "test_size" in data
        assert "tp" in data
        assert "fp" in data
        assert "tn" in data
        assert "fn" in data

    def test_summary_values(self):
        r = client.get("/api/summary")
        data = r.json()
        assert data["test_size"] == 511804
        assert data["predicted_attacks"] == 16670
        assert data["tp"] == 16655
        assert data["fp"] == 15
        assert data["tn"] == 224960
        assert data["fn"] == 270174
        assert abs(data["recall"] - 0.0581) < 0.001
        assert abs(data["precision"] - 0.9991) < 0.001


class TestDetectionEndpoint:
    def test_detection_returns_200(self):
        r = client.get("/api/detection")
        assert r.status_code == 200

    def test_detection_confusion_matrix(self):
        r = client.get("/api/detection")
        data = r.json()
        cm = data["confusion_matrix"]
        assert cm["tp"] == 16655
        assert cm["fp"] == 15
        assert cm["tn"] == 224960
        assert cm["fn"] == 270174

    def test_detection_metrics(self):
        r = client.get("/api/detection")
        data = r.json()
        assert "pr_auc" in data
        assert "roc_auc" in data
        assert "precision" in data
        assert "recall" in data
        assert "f1" in data
        assert "mcc" in data


class TestIncidentsEndpoint:
    def test_incidents_returns_200(self):
        r = client.get("/api/incidents")
        assert r.status_code == 200

    def test_incidents_count(self):
        r = client.get("/api/incidents")
        data = r.json()
        assert len(data) == 5

    def test_incident_404(self):
        r = client.get("/api/incidents/INVALID-ID")
        assert r.status_code == 404

    def test_incident_404_evidence(self):
        r = client.get("/api/evidence/INVALID-ID")
        assert r.status_code == 404

    def test_incident_detail(self):
        r = client.get("/api/incidents/INC-00004")
        assert r.status_code == 200
        data = r.json()
        assert data["incident_id"] == "INC-00004"


class TestEvidenceEndpoint:
    def test_evidence_returns_200(self):
        r = client.get("/api/evidence")
        assert r.status_code == 200

    def test_evidence_pagination(self):
        r = client.get("/api/evidence?page=1&limit=5")
        data = r.json()
        assert data["total"] == 16670
        assert len(data["evidence"]) == 5
        assert data["page"] == 1
        assert data["limit"] == 5

    def test_evidence_invalid_page(self):
        r = client.get("/api/evidence?page=0")
        assert r.status_code == 422

    def test_evidence_search_total_and_sort(self):
        response = client.get("/api/evidence", params={"search": "BENIGN", "sort": "newest", "limit": 2})
        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 15
        assert data["evidence"][0]["evidence_id"] == "EVT-016670"

    def test_historical_digest_and_missing_payload(self, monkeypatch, tmp_path):
        url = "/api/evidence/EVT-000001/integrity"
        assert client.get(url).json()["status"] == "match"
        monkeypatch.setattr("src.forensics.evidence_generator.RAWFLOWS_DIR", tmp_path)
        assert client.get(url).json()["status"] == "unavailable"
        (tmp_path / "EVT-000001.json").write_text("{}", encoding="utf-8")
        assert client.get(url).json()["status"] == "mismatch"

    def test_local_shap_representative_maps_to_source_row(self):
        data = client.get("/api/xai/evidence/EVT-000001").json()
        assert data["representative"] == "earliest"
        assert data["sample_index"] == 18873

    def test_evidence_detail(self):
        r = client.get("/api/evidence?page=1&limit=1")
        data = r.json()
        if data["evidence"]:
            ev_id = data["evidence"][0]["evidence_id"]
            r2 = client.get(f"/api/evidence/{ev_id}")
            assert r2.status_code == 200

    def test_evidence_404(self):
        r = client.get("/api/evidence/NONEXISTENT-ID")
        assert r.status_code == 404


class TestTimelineEndpoint:
    def test_timeline_returns_200(self):
        r = client.get("/api/timeline/INC-00004")
        assert r.status_code == 200

    def test_timeline_pagination(self):
        r = client.get("/api/timeline/INC-00004?page=1&limit=10")
        data = r.json()
        assert data["total_events"] == 16655
        assert len(data["events"]) == 10
        assert data["page"] == 1
        assert data["limit"] == 10

    def test_timeline_404(self):
        r = client.get("/api/timeline/INVALID")
        assert r.status_code == 404


class TestRCAEndpoint:
    def test_rca_returns_200(self):
        r = client.get("/api/rca/INC-00004")
        assert r.status_code == 200

    def test_rca_404(self):
        r = client.get("/api/rca/INVALID")
        assert r.status_code == 404


class TestXAIEndpoint:
    def test_xai_global_returns_200(self):
        r = client.get("/api/xai/global")
        assert r.status_code == 200

    def test_xai_global_has_features(self):
        r = client.get("/api/xai/global")
        data = r.json()
        assert "top_15_features" in data or "top_features" in data


class TestProvenanceEndpoint:
    def test_provenance_returns_200(self):
        r = client.get("/api/provenance")
        assert r.status_code == 200

    def test_provenance_links(self):
        r = client.get("/api/provenance")
        data = r.json()
        assert data["total_links"] == 11
        assert data["links_verified"] == 11


class TestHealthEndpoint:
    def test_health_returns_200(self):
        r = client.get("/api/health")
        assert r.status_code == 200

    def test_health_consistency(self):
        r = client.get("/api/health")
        data = r.json()
        assert data["consistency_check"] == "PASS"


class TestConsistencyAssertions:
    """Verify the sum(per-family attack TP) == overall TP invariant."""

    def test_family_tp_sum_equals_overall_tp(self):
        """sum(per-family attack TP) == overall TP assertion."""
        r = client.get("/api/summary")
        summary = r.json()

        r2 = client.get("/api/detection")
        detection = r2.json()

        family_tp_sum = (
            detection["family_diagnostics"]["ddos"]["tp"]
            + detection["family_diagnostics"]["portscan"]["tp"]
        )
        assert family_tp_sum == summary["tp"], (
            f"sum(per-family TP)={family_tp_sum} != overall TP={summary['tp']}"
        )
