from fastapi import FastAPI
import pandas as pd
from pydantic import BaseModel, Field
import joblib
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins = ["*"],
    allow_methods = ["*"],
    allow_headers = ["*"]
)

model = joblib.load('Model_Pipeline.pkl')

class Features(BaseModel):
    N : int = Field(...,description = "Nitrogen content in ppm")
    P : int = Field(...,description = 'Phosphorous content in the soil')
    K : int = Field(...,description = 'Potassium content in the soil')
    temperature : float = Field(...,description = 'Ambient temperature recorded at the farm.')
    humidity : float = Field(..., description = 'Relative humidity at the location.')
    ph : float = Field(...,description = 'Soil pH level, indicating acidity or alkalinity.')
    rainfall : float = Field(...,description = 'Amount of rainfall received.')
    soil_moisture : float = Field(...,description = 'Percentage of water content in the soil.')
    soil_type: int = Field(...,description = 'Type of soil (1 = Sandy, 2 = Loamy, 3 = Clay).')
    sunlight_exposure : float = Field(...,description = 'Type of soil (1 = Sandy, 2 = Loamy, 3 = Clay). (hrs/day)')
    wind_speed : float = Field(...,description = "Wind speed at the farm. (km/h)")
    co2_concentration : float = Field(...,description = "(ppm): Carbon dioxide concentration in the air.")
    organic_matter : float = Field(...,description = " (%): Percentage of organic material in the soil.")
    irrigation_frequency : int = Field(...,description = "(times/week): Frequency of irrigation.")
    crop_density : float = Field(...,description = "(plants/m²): Number of plants per square meter.")
    pest_pressure : float = Field(...,description = "(index): Level of pest infestation")
    fertilizer_usage : float = Field(...,description = "(kg/ha): Amount of fertilizer applied per hectare.")
    growth_stage : int = Field(...,description = 'Current growth stage of the crop (1 = Seedling, 2 = Vegetative, 3 = Flowering).')
    urban_area_proximity : float = Field(...,description = '(km): Distance to the nearest urban area.')
    water_source_type : int = Field(...,description = 'Type of water source used for irrigation (1 = River, 2 = Groundwater, 3 = Recycled).')
    frost_risk : float = Field(...,description = 'Risk of frost occurrence')
    water_usage_efficiency : float = Field(...,description = '(L/kg): Efficiency of water usage per kilogram of crop yield.')




columns = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall',
       'soil_moisture', 'soil_type', 'sunlight_exposure', 'wind_speed',
       'co2_concentration', 'organic_matter', 'irrigation_frequency',
       'crop_density', 'pest_pressure', 'fertilizer_usage', 'growth_stage',
       'urban_area_proximity', 'water_source_type', 'frost_risk',
       'water_usage_efficiency']

@app.get('/')
def greet():
    return "This iss my first project of my own"

@app.post('/predict')
def predict(features : Features):
    row = pd.DataFrame([features.dict()],columns = columns)
    prediction = model.predict(row)
    probability = model.predict_proba(row)
    
    return {
        "Crop_Prediction_type":prediction[0],
        "Probability" : probability.tolist()[0]
    }
    