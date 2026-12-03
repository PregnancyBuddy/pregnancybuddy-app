from fastapi import FastAPI

app = FastAPI(title="PregnancyBuddy API")


@app.get("/health")
def health():
    return {"status": "ok"}
