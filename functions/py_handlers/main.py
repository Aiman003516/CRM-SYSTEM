# main.py inside py_handlers folder
import os
import firebase_admin
from firebase_functions import https_fn
from firebase_admin import initialize_app
import pandas as pd
from statsmodels.tsa.holtwinters import SimpleExpSmoothing
import google.generativeai as genai

# Initialize Firebase Admin SDK and AI Client
initialize_app()

# Configure the Gemini AI client using a secret from the environment
if "GEMINI_KEY" in os.environ:
    genai.configure(api_key=os.environ["GEMINI_KEY"])

@https_fn.on_call(cors=True, secrets=["GEMINI_KEY"])
def get_forecast(req: https_fn.CallableRequest):
    """
    Receives a list of data points and returns a simple forecast.
    """
    if not req.data or 'values' not in req.data or not isinstance(req.data['values'], list):
        raise https_fn.HttpsError(code=https_fn.FunctionsErrorCode.INVALID_ARGUMENT, message='The function must be called with a "values" array.')

    data_values = req.data['values']
    if len(data_values) < 2:
        raise https_fn.HttpsError(code=https_fn.FunctionsErrorCode.FAILED_PRECONDITION, message='At least two data points are required for a forecast.')

    try:
        series = pd.Series(data_values)
        model = SimpleExpSmoothing(series, initialization_method="heuristic").fit()
        forecast = model.forecast(1)
        return {"forecastValue": forecast.iloc[0]}
    except Exception as e:
        print(f"Error during forecast calculation: {e}")
        raise https_fn.HttpsError(code=https_fn.FunctionsErrorCode.INTERNAL, message='An unexpected error occurred while generating the forecast.')


@https_fn.on_call(cors=True, secrets=["GEMINI_KEY"])
def generate_formula(req: https_fn.CallableRequest):
    """
    Receives a natural language prompt and a list of field names, 
    and returns a spreadsheet-style formula.
    """
    if not genai:
        raise https_fn.HttpsError(code=https_fn.FunctionsErrorCode.INTERNAL, message="AI client not initialized.")
    
    if not req.data or 'prompt' not in req.data or 'fields' not in req.data:
        raise https_fn.HttpsError(code=https_fn.FunctionsErrorCode.INVALID_ARGUMENT, message='The function must be called with "prompt" and "fields" arguments.')

    user_prompt = req.data['prompt']
    fields = req.data['fields']

    try:
        model = genai.GenerativeModel('gemini-1.5-flash')
        
        system_prompt = f"""
            You are a spreadsheet formula expert. Your task is to convert a user's natural language request into a single, valid spreadsheet formula string.
            The user will provide a prompt and a list of available column names.
            You MUST use the exact column names provided, enclosed in square brackets.
            You MUST respond with ONLY the formula string. Do not add any explanation or formatting.
            
            Available Columns: {fields}
            
            Example Request Prompt: "calculate the profit margin"
            Example Available Columns: ['Total Sales', 'Costs']
            Example Output: =([Total Sales] - [Costs]) / [Total Sales]
        """
        
        full_prompt = f"{system_prompt}\nUser Request Prompt: \"{user_prompt}\""
        response = model.generate_content(full_prompt)
        
        return {"formula": response.text.strip()}

    except Exception as e:
        print(f"Error during formula generation: {e}")
        raise https_fn.HttpsError(code=https_fn.FunctionsErrorCode.INTERNAL, message='An unexpected error occurred while generating the formula.')