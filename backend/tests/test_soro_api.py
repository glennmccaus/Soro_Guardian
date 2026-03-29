"""Backend API tests for SORO Guardian"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://project-void.preview.emergentagent.com').rstrip('/')

@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s

# Health check
def test_api_root(client):
    r = client.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    data = r.json()
    assert data.get("message") == "SORO Guardian API online"

# Auth
def test_auth_me(client):
    r = client.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 200
    data = r.json()
    assert data["id"] == "user_glenn"
    assert data["full_name"] == "Glenn"
    assert data["role"] == "admin"

# Entities - PoohbahWorkshopSession list
def test_list_poohbah_sessions(client):
    r = client.get(f"{BASE_URL}/api/entities/PoohbahWorkshopSession")
    assert r.status_code == 200
    assert isinstance(r.json(), list)

# Entities - Create, Get, Update, Delete
def test_create_and_get_session(client):
    payload = {"session_title": "TEST_session", "stage": "inspection"}
    r = client.post(f"{BASE_URL}/api/entities/PoohbahWorkshopSession", json=payload)
    assert r.status_code == 200
    data = r.json()
    assert data["session_title"] == "TEST_session"
    assert data["stage"] == "inspection"
    assert "id" in data
    session_id = data["id"]

    # GET
    r2 = client.get(f"{BASE_URL}/api/entities/PoohbahWorkshopSession/{session_id}")
    assert r2.status_code == 200
    assert r2.json()["id"] == session_id

    # UPDATE
    r3 = client.patch(f"{BASE_URL}/api/entities/PoohbahWorkshopSession/{session_id}", json={"stage": "proposal_pending"})
    assert r3.status_code == 200
    assert r3.json()["stage"] == "proposal_pending"

    # DELETE
    r4 = client.delete(f"{BASE_URL}/api/entities/PoohbahWorkshopSession/{session_id}")
    assert r4.status_code == 200

    # Verify deleted
    r5 = client.get(f"{BASE_URL}/api/entities/PoohbahWorkshopSession/{session_id}")
    assert r5.status_code == 404

# Entities - sort and limit params
def test_list_with_sort_and_limit(client):
    r = client.get(f"{BASE_URL}/api/entities/PoohbahWorkshopSession?sort=-created_date&limit=50")
    assert r.status_code == 200
    assert isinstance(r.json(), list)
