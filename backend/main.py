
from pathlib import Path
from io import BytesIO

import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from torchvision import transforms

from model import PlantDiseaseCNN


# Application
app = FastAPI(
    title="PlantCare AI API",
    description="Tomato plant disease detection API",
    version="1.0.0"
)

# Allow requests from the React frontend
app.add_middleware(
    CORSMiddleware,
   allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "https://plant-care-ai-mu.vercel.app",
],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Model configuration
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "plantcare_cnn.pth"

device = torch.device("cpu")

checkpoint = torch.load(
    MODEL_PATH,
    map_location=device,
    weights_only=True
)

class_names = checkpoint["class_names"]

model = PlantDiseaseCNN(
    num_classes=checkpoint["num_classes"]
)

model.load_state_dict(checkpoint["model_state_dict"])
model.to(device)
model.eval()


# Image preprocessing (must match Colab)
transform = transforms.Compose([
    transforms.Resize((
        checkpoint["image_size"],
        checkpoint["image_size"]
    )),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=checkpoint["normalize_mean"],
        std=checkpoint["normalize_std"]
    )
])


def readable_name(class_name):
    name = class_name.replace("Tomato___", "")
    name = name.replace("_", " ")
    return name


@app.get("/")
def home():
    return {
        "message": "PlantCare AI API is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model_loaded": True,
        "num_classes": len(class_names)
    }


@app.post("/predict")
async def predict(file: UploadFile = File(...)):

    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG, PNG, or WEBP image."
        )

    try:
        contents = await file.read()

        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=400,
                detail="Image must be smaller than 10 MB."
            )

        image = Image.open(BytesIO(contents)).convert("RGB")
        input_tensor = transform(image).unsqueeze(0).to(device)

        with torch.no_grad():
            outputs = model(input_tensor)
            probabilities = torch.softmax(outputs, dim=1)[0]

        confidence, predicted_index = torch.max(probabilities, dim=0)

        predicted_class = class_names[predicted_index.item()]

        top_values, top_indices = torch.topk(
            probabilities, k=min(3, len(class_names))
        )

        top_predictions = [
            {
                "class_name": class_names[index.item()],
                "disease_name": readable_name(class_names[index.item()]),
                "confidence": round(value.item() * 100, 2)
            }
            for value, index in zip(top_values, top_indices)
        ]

        return {
            "success": True,
            "class_name": predicted_class,
            "disease_name": readable_name(predicted_class),
            "confidence": round(confidence.item() * 100, 2),
            "top_predictions": top_predictions
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=f"Could not process image: {str(error)}"
        )
