import asyncio
import random
import json # We will use this, though FastAPI's send_json handles it
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def read_root():
    return {"Status": "Log Generator is running"}


@app.websocket("/ws/log")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("Client connected")

    log_levels = ["INFO", "WARNING", "ERROR", "CRITICAL", "DEBUG"]
    log_messages = [
        "User login successful",
        "Data processing complete",
        "Failed to connect to database",
        "System overload detected",
        "Cache cleared",
        "API request received",
        "Security vulnerability patched",
    ]

    try:
        while True:
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            level = random.choice(log_levels)
            message = random.choice(log_messages)

            # --- CHANGE #1: Create a dictionary instead of a string ---
            # We now create a structured Python dictionary for each log.
            log_data = {
                "timestamp": timestamp,
                "level": level,
                "message": message,
            }

            # --- CHANGE #2: Send JSON instead of text ---
            # The send_json method automatically converts our dictionary to a JSON string.
            await websocket.send_json(log_data)

            await asyncio.sleep(random.uniform(0.5, 2.0))

    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"An error occurred: {e}")