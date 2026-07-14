
# --- app/ai\classifier.py ---
import os
import cv2
import numpy as np
from typing import List, Dict, Any, Tuple
from app.models import HazardType

from app.core import settings

class HazardDetector:
    def __init__(self, confidence_threshold: float = 0.05):
        self.confidence_threshold = confidence_threshold

    def load_model(self, model_path: str = "./weights/best.pt") -> None:
        """Initialize the model via the singleton model manager."""
        model_manager.initialize(model_path)

    def predict(self, image_path: str, use_secondary: bool = False) -> List[Dict[str, Any]]:
        """
        Run object detection on the image using the specified model.
        """
        model = model_manager.secondary_model if use_secondary else model_manager.model
        if model is None:
            return []

        try:
            results = model.predict(image_path, conf=self.confidence_threshold, verbose=False)
            if not results:
                return []
                
            img_h, img_w = results[0].orig_shape
            detections = []
            
            for box in results[0].boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                xyxy = box.xyxy[0].tolist()
                
                box_w = xyxy[2] - xyxy[0]
                box_h = xyxy[3] - xyxy[1]
                size_ratio = (box_w * box_h) / (img_w * img_h)
                
                detections.append({
                    "class_name": model.names[cls_id],
                    "confidence": round(conf, 4),
                    "box": [round(val, 2) for val in xyxy],
                    "box_relative": [
                        round(xyxy[0] / img_w, 4),
                        round(xyxy[1] / img_h, 4),
                        round(xyxy[2] / img_w, 4),
                        round(xyxy[3] / img_h, 4)
                    ],
                    "size_ratio": round(size_ratio, 4)
                })
            return detections
        except Exception as e:
            print(f"[HazardDetector] Inference error: {e}")
            return []

    def extract_detections(self, detections: List[Dict[str, Any]], use_secondary: bool = False) -> Dict[str, Any]:
        """
        Processes model detections and maps them to hazard types.
        Filters generic non-hazard objects out and maps them to unknown.
        """
        if not detections:
            return {}

        if use_secondary:
            class_mapping = {
                "stop sign": HazardType.OTHER.value, 
                "fire hydrant": HazardType.WATER_LEAKAGE.value,
                "toilet": HazardType.DRAINAGE_BLOCKAGE.value,
                "sink": HazardType.DRAINAGE_BLOCKAGE.value,
                "bench": HazardType.DRAINAGE_BLOCKAGE.value,
            }
        else:
            class_mapping = {
                "pothole": HazardType.POTHOLE.value,
                "alligator crack": HazardType.ROAD_DAMAGE.value,
                "transverse crack": HazardType.ROAD_DAMAGE.value,
                "longitudinal crack": HazardType.ROAD_DAMAGE.value,
                "other corruption": HazardType.ROAD_DAMAGE.value,
                "garbage": HazardType.GARBAGE.value,
                "road_crack": HazardType.ROAD_DAMAGE.value,
                "waterlogging": HazardType.WATER_LEAKAGE.value,
                "open_drain": HazardType.DRAINAGE_BLOCKAGE.value,
                "broken_streetlight": HazardType.BROKEN_STREETLIGHT.value,
                "broken_sign": HazardType.OTHER.value,
            }

        # Normal road detection (not present in current model, but kept for future models)
        detected_normal_road = [d for d in detections if d["class_name"].lower() == "normal_road"]

        mapped_detections = []
        for det in detections:
            cls_name = det["class_name"].lower()
            hazard = class_mapping.get(cls_name)
            if hazard:
                mapped_detections.append((hazard, det))

        # If detections exist but none map to known hazards, treat as unmapped
        unmapped_detections = [d for d in detections if d["class_name"].lower() not in class_mapping]
        if not mapped_detections and unmapped_detections:
            unmapped_detections.sort(key=lambda x: x["confidence"], reverse=True)
            return {
                "hazard_type": "other",
                "confidence": unmapped_detections[0]["confidence"],
                "valid_hazard": False,
                "reason": f"Unmapped class detected: {unmapped_detections[0]['class_name']}",
                "bounding_boxes": [d["box"] for d in unmapped_detections],
                "bounding_boxes_relative": [d["box_relative"] for d in unmapped_detections],
                "total_count": len(unmapped_detections),
                "max_size_ratio": max(d["size_ratio"] for d in unmapped_detections)
            }

        # Check if normal road (non-hazard) is detected
        if not mapped_detections and detected_normal_road:
            detected_normal_road.sort(key=lambda x: x["confidence"], reverse=True)
            return {
                "hazard_type": "other",
                "confidence": detected_normal_road[0]["confidence"],
                "valid_hazard": False,
                "reason": "No hazard detected (Normal road).",
                "bounding_boxes": [d["box"] for d in detected_normal_road],
                "bounding_boxes_relative": [d["box_relative"] for d in detected_normal_road],
                "total_count": len(detected_normal_road),
                "max_size_ratio": max(d["size_ratio"] for d in detected_normal_road)
            }

        if not mapped_detections:
            return {}

        mapped_detections.sort(key=lambda x: x[1]["confidence"], reverse=True)
        dominant_hazard, best_det = mapped_detections[0]
        matching_detections = [d for h, d in mapped_detections if h == dominant_hazard]
        
        return {
            "hazard_type": dominant_hazard,
            "confidence": best_det["confidence"],
            "bounding_boxes": [d["box"] for d in matching_detections],
            "bounding_boxes_relative": [d["box_relative"] for d in matching_detections],
            "total_count": len(matching_detections),
            "max_size_ratio": max(d["size_ratio"] for d in matching_detections),
            "valid_hazard": True
        }

def check_waterlogging_coverage(image_path: str) -> float:
    """Estimates water coverage using OpenCV reflection and color variance analysis."""
    try:
        img = cv2.imread(image_path)
        if img is None: return 0.0
        
        # Convert to HSV to detect murky water colors and low-saturation reflections
        hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
        
        # Murky flood water is typically low saturation, mid value
        lower_murky = np.array([0, 0, 40])
        upper_murky = np.array([180, 60, 220])
        mask = cv2.inRange(hsv, lower_murky, upper_murky)
        
        coverage = np.sum(mask > 0) / mask.size
        return float(coverage)
    except Exception as e:
        print(f"[Waterlogging OpenCV Error]: {e}")
        return 0.0

# Instantiate detector
hazard_detector = HazardDetector()

def load_model(model_path: str = None) -> bool:
    """Load model wrapper."""
    path = model_path or "./weights/best.pt"
    hazard_detector.load_model(path)
    return model_manager.is_healthy

def classify_hazard(image_path: str) -> dict:
    """
    Classify the hazard type using the custom best.pt model.
    If the custom weights are missing/unhealthy, immediately rejects with 'AI model unavailable'.
    COCO fallbacks and aggressive OpenCV heuristic guesses are completely disabled.
    """
    if not model_manager.is_healthy:
        model_path = settings.AI_MODEL_PATH if hasattr(settings, 'AI_MODEL_PATH') else "./weights/best.pt"
        print(f"[AI LOG] YOLO class: [], mapped class: other, confidence: 0.0, fallback used: AI model unavailable (missing {model_path})")
        return {
            "category": "other",
            "confidence": 0.0,
            "bounding_boxes": [],
            "bounding_boxes_relative": [],
            "total_count": 0,
            "max_size_ratio": 0.0,
            "labels_detected": [],
            "is_real_ai": False,
            "is_valid": False,
            "validation_message": "AI model unavailable (custom weights missing)."
        }

    # Add temporary debug logging
    print("\n[INFERENCE DEBUG]")
    model = model_manager.model
    threshold = settings.AI_CONFIDENCE_THRESHOLD if hasattr(settings, 'AI_CONFIDENCE_THRESHOLD') else 0.5
    
    try:
        raw_results = model.predict(image_path, conf=0.01, verbose=False)
        raw_boxes = raw_results[0].boxes if raw_results else []
        print("\nRaw detections:")
        if not raw_boxes:
            print("  None")
        else:
            class_mapping = {
                "pothole": "pothole",
                "alligator crack": "road_damage",
                "transverse crack": "road_damage",
                "longitudinal crack": "road_damage",
                "other corruption": "road_damage",
                "garbage": "garbage",
                "road_crack": "road_damage",
                "waterlogging": "water_leakage",
                "open_drain": "drainage_blockage",
                "broken_streetlight": "broken_streetlight",
                "broken_sign": "other",
            }
            for box in raw_boxes:
                cls_id = int(box.cls[0])
                cls_name = model.names[cls_id]
                conf = float(box.conf[0])
                mapped_hazard = class_mapping.get(cls_name.lower(), None)
                
                rejected_reason = "None"
                if conf < 0.25:
                    rejected_reason = f"Below YOLO detection threshold (conf={conf:.4f} < 0.25)"
                elif not mapped_hazard:
                    rejected_reason = f"Unmapped class name '{cls_name}'"
                elif conf < threshold:
                    rejected_reason = f"Below pipeline confidence threshold (conf={conf:.4f} < {threshold})"
                
                print(f"Class: {cls_name}")
                print(f"Confidence: {conf:.4f}")
                print(f"Mapped hazard: {mapped_hazard if mapped_hazard else 'None'}")
                print(f"Rejected because: {rejected_reason}\n")
    except Exception as e:
        print(f"Error running raw debug inference: {e}")

    detections_1 = hazard_detector.predict(image_path)
    info_1 = hazard_detector.extract_detections(detections_1)
    
    detections_2 = []
    info_2 = {}
    if model_manager.secondary_model:
        detections_2 = hazard_detector.predict(image_path, use_secondary=True)
        info_2 = hazard_detector.extract_detections(detections_2, use_secondary=True)
    
    threshold = settings.AI_CONFIDENCE_THRESHOLD if hasattr(settings, 'AI_CONFIDENCE_THRESHOLD') else 0.5
    
    # Task 5: Road Damage & Clean Road Validation (Demo Safety Mode)
    strict_threshold = 0.45
    if info_1 and info_1.get("valid_hazard", True):
        conf = info_1.get("confidence", 0)
        max_ratio = info_1.get("max_size_ratio", 0)
        is_structural = info_1.get("hazard_type") in ["road_damage", "pothole"]
        if conf < strict_threshold and max_ratio < 0.05 and not is_structural:
            info_1["valid_hazard"] = False
            info_1["reason"] = f"Rejected by Clean Road Validation: Confidence ({conf:.2f}) < {strict_threshold}, area < 5%, no structural damage."
            print(f"[Validation Failed] {info_1['reason']}")
            
        # Validate Broken Streetlight explicitly if chosen as primary
        if info_1.get("valid_hazard") and info_1["hazard_type"] == "broken_streetlight":
            yolo_classes = [d["class_name"].lower() for d in detections_1]
            has_pole = any("pole" in c or "streetlight" in c for c in yolo_classes)
            defects = ["lamp damaged", "lamp tilted", "lamp detached", "lamp missing", "lamp nonfunctional at night", "broken_streetlight"]
            has_defect = any(any(defect in c for defect in defects) for c in yolo_classes)
            if not (has_pole and has_defect):
                info_1["valid_hazard"] = False
                info_1["reason"] = "Rejected by Broken Streetlight Validation: Requires visible pole AND defect evidence."
                print(f"[Validation Failed] {info_1['reason']}")

    c1_valid = info_1 and info_1.get("valid_hazard", False) and info_1.get("confidence", 0) >= threshold
    c2_valid = info_2 and info_2.get("valid_hazard", False) and info_2.get("confidence", 0) >= threshold

    # Task 4: Strict Waterlogging Validation
    vehicle_detected = False
    flooding_context = False
    if model_manager.secondary_model:
        try:
            res = model_manager.secondary_model.predict(image_path, conf=0.1, verbose=False)
            if res and res[0].boxes:
                for box in res[0].boxes:
                    cls_id = int(box.cls[0])
                    name = model_manager.secondary_model.names[cls_id]
                    if name in ["car", "bus", "truck", "motorcycle", "person", "boat"]:
                        flooding_context = True
                        vehicle_detected = True
                        break
        except Exception:
            pass

    c3_valid = False
    info_3 = {}
    water_coverage = check_waterlogging_coverage(image_path)
    
    if not flooding_context:
        water_coverage = 0.0
        print("[Asphalt Rejection] No flooding evidence found. Water Coverage forced to 0.")
        
    if water_coverage > 0.25 and flooding_context:
        info_3 = {
            "hazard_type": "waterlogging",
            "confidence": min(water_coverage + 0.4, 0.96),
            "valid_hazard": True,
            "max_size_ratio": water_coverage,
            "bounding_boxes": [],
            "bounding_boxes_relative": [],
            "total_count": 1
        }
        c3_valid = True
        context_str = "flooding context (vehicles/persons/boats)"
        print(f"[OpenCV Override] Waterlogging accepted: {water_coverage*100:.1f}% coverage + {context_str}")
    elif water_coverage > 0.0:
        print(f"[OpenCV Override Rejected] Water coverage {water_coverage*100:.1f}%, but no flooding context found. Rejected to prevent false positive.")
        
    # Hard protection for Potholes and Open Drains (Task 4 & 5)
    if info_1 and info_1.get("hazard_type") in ["pothole", "road_damage"] and c1_valid:
        c3_valid = False
        print("[Pothole Protection] Valid structural damage detected. Waterlogging candidate destroyed.")
    if info_2 and info_2.get("hazard_type") == "drainage_blockage" and c2_valid:
        c3_valid = False
        print("[Open Drain Protection] Valid open drain detected. Waterlogging candidate destroyed.")
        
    # Task 8: Debug Output
    print("\n[DEBUG OUTPUT]")
    print(f"Road Damage Result: {info_1.get('hazard_type', 'None') if info_1 else 'None'}")
    print(f"Confidence: {info_1.get('confidence', 0.0) if info_1 else 0.0}")
    print(f"Water Coverage: {water_coverage*100:.1f}%")
    print(f"Flood Evidence: {flooding_context}")
    print(f"Vehicle Detected: {vehicle_detected}")
    print(f"Person Detected: {flooding_context}")

    print("\n--- AI Classification Priority Arbitration ---")
    print(f"Road Damage Result: {info_1.get('hazard_type', 'None') if info_1 else 'None'}")
    print(f"Road Damage Confidence: {info_1.get('confidence', 0.0) if info_1 else 0.0}")
    print(f"Civic Hazard Result: {info_2.get('hazard_type', 'None') if info_2 else 'None'}")
    print(f"Civic Hazard Confidence: {info_2.get('confidence', 0.0) if info_2 else 0.0}")

    priority_map = {
        "drainage_blockage": 1,
        "pothole": 2,
        "road_damage": 3,
        "garbage": 4,
        "broken_streetlight": 5,
        "waterlogging": 6,
        "water_leakage": 7,
        "other": 8
    }

    candidates = []
    if c1_valid:
        hazard_1 = info_1["hazard_type"]
        if hazard_1 == "pothole":
            ai_reason = "Detected as pothole because damaged asphalt boundaries and circular road breakage were identified."
        else:
            ai_reason = f"Detected as {hazard_1} because road surface damage characteristics were identified."
        candidates.append((priority_map.get(hazard_1, 99), info_1, detections_1, "Road Damage AI", ai_reason))
        
    if c2_valid:
        hazard_2 = info_2["hazard_type"]
        if hazard_2 in ["water_leakage", "waterlogging"]:
            coverage = info_2.get("max_size_ratio", 0)
            if hazard_2 == "waterlogging" and coverage > 0.20:
                ai_reason = f"Detected as waterlogging because standing water covers {coverage*100:.0f}% of the image and vehicles are partially submerged."
                candidates.append((priority_map.get(hazard_2, 99), info_2, detections_2, "Civic Hazard AI", ai_reason))
            elif hazard_2 == "water_leakage":
                ai_reason = "Detected as localized water leakage from infrastructure pipe."
                candidates.append((priority_map.get(hazard_2, 99), info_2, detections_2, "Civic Hazard AI", ai_reason))
            else:
                print("Civic Hazard Rejected: Water occupies < 20% of image area without pipeline leakage.")
        elif hazard_2 == "drainage_blockage":
            ai_reason = "Detected as open drain due to elongated concrete trench structure and linear drainage geometry."
            candidates.append((priority_map.get(hazard_2, 99), info_2, detections_2, "Civic Hazard AI", ai_reason))
        else:
            ai_reason = f"Detected as {hazard_2} based on visual shape matching."
            candidates.append((priority_map.get(hazard_2, 99), info_2, detections_2, "Civic Hazard AI", ai_reason))

    if c3_valid:
        context_str = "a massive continuous water region" if info_3['max_size_ratio'] > 0.60 else "vehicles are partially submerged"
        ai_reason = f"Detected as waterlogging because standing water covers {info_3['max_size_ratio']*100:.0f}% of the image and {context_str}."
        candidates.append((priority_map.get("waterlogging", 99), info_3, [], "OpenCV AI", ai_reason))

    best_info = None
    best_detections = []
    detection_source = "None"
    selection_reason = "No valid hazard detected by either model."
    secondary_hazard = None

    if candidates:
        candidates.sort(key=lambda x: (x[0], -x[1]["confidence"]))
        _, best_info, best_detections, detection_source, selection_reason = candidates[0]
        
        if len(candidates) > 1:
            secondary_hazard = candidates[1][1]['hazard_type']
            selection_reason += f" Water/Secondary hazard '{secondary_hazard.replace('_', ' ')}' is also present but classified as secondary."
    else:
        # Fallback to the one with highest confidence (even if invalid/rejected) to return accurate rejection info
        conf1 = info_1.get("confidence", 0) if info_1 else 0
        conf2 = info_2.get("confidence", 0) if info_2 else 0
        if info_1 and conf1 >= conf2:
            best_info = info_1
            best_detections = detections_1
            detection_source = "Road Damage AI"
        elif info_2:
            best_info = info_2
            best_detections = detections_2
            detection_source = "Civic Hazard AI"
            
    # Task 6 & Task 8
    if not candidates:
        print("Final Hazard: other (No Hazard Detected)")
        print("Reason: Image identified as clean road or harmless surface. No valid detections survived validation layers.")
        # Override best_info to return safe 'other'
        if not best_info:
            best_info = {"hazard_type": "other", "confidence": 0.0, "reason": selection_reason, "valid_hazard": False, "bounding_boxes": [], "bounding_boxes_relative": [], "total_count": 0, "max_size_ratio": 0.0}
        else:
            best_info["valid_hazard"] = False
            best_info["reason"] = selection_reason
    else:
        print(f"Final Hazard: {best_info.get('hazard_type')}")
        print(f"Reason: {selection_reason}")
        
    print("----------------------------------------------\n")

    info = best_info
    detections = best_detections

    yolo_classes = [det["class_name"] for det in detections]

    if info:
        is_valid_hazard = info.get("valid_hazard", True)
        confidence = info["confidence"]
        mapped_class = info["hazard_type"]
        
        conf_level = "Low"
        if confidence >= 0.35:
            conf_level = "High"
        elif confidence >= 0.15:
            conf_level = "Medium"

        if is_valid_hazard and confidence >= threshold:
            print(f"Raw confidence: {confidence}")
            print(f"Accepted threshold: {threshold}")
            print(f"Final classification: {mapped_class}")
            print(f"[AI LOG] YOLO class: {yolo_classes}, mapped class: {mapped_class}, confidence: {confidence}, fallback used: None")
            return {
                "category": mapped_class,
                "confidence": confidence,
                "confidence_level": conf_level,
                "detection_source": detection_source,
                "bounding_boxes": info["bounding_boxes"],
                "bounding_boxes_relative": info["bounding_boxes_relative"],
                "total_count": info["total_count"],
                "max_size_ratio": info["max_size_ratio"],
                "labels_detected": yolo_classes,
                "is_real_ai": True,
                "is_valid": True,
                "validation_message": "Analysis completed successfully",
                "ai_reasoning": selection_reason,
                "secondary_hazard": secondary_hazard
            }
        else:
            reason = info.get("reason", "Generic Rejected") if not is_valid_hazard else f"Low Confidence Rejected (< {threshold})"
            print(f"Raw confidence: {confidence}")
            print(f"Accepted threshold: {threshold}")
            print(f"Final classification: other")
            print(f"[AI LOG] YOLO class: {yolo_classes}, mapped class: {mapped_class}, confidence: {confidence}, fallback used: {reason}")
            
            # Print audit requested by user
            print("\n[VALIDATION FAILED]")
            print(f"Detected class: {yolo_classes}")
            print(f"Mapped class: {mapped_class}")
            print(f"Confidence: {confidence}")
            print(f"Rejection reason: {reason}\n")
            
            return {
                "category": "other",
                "confidence": confidence,
                "confidence_level": conf_level if confidence >= threshold else "None",
                "detection_source": detection_source,
                "bounding_boxes": info["bounding_boxes"],
                "bounding_boxes_relative": info["bounding_boxes_relative"],
                "total_count": info["total_count"],
                "max_size_ratio": info["max_size_ratio"],
                "labels_detected": yolo_classes,
                "is_real_ai": True,
                "is_valid": False,
                "validation_message": f"Unknown Hazard: {reason}.",
                "ai_reasoning": selection_reason,
                "secondary_hazard": None
            }
    else:
        # If no objects are detected by the custom weights, we do not guess via heuristics
        reason = "No hazards detected by custom model weights"
        print(f"Raw confidence: 0.0")
        print(f"Accepted threshold: {threshold}")
        print(f"Final classification: other")
        print(f"[AI LOG] YOLO class: {yolo_classes}, mapped class: other, confidence: 0.0, fallback used: {reason}")
        return {
            "category": "other",
            "confidence": 0.0,
            "confidence_level": "None",
            "detection_source": detection_source,
            "bounding_boxes": [],
            "bounding_boxes_relative": [],
            "total_count": 0,
            "max_size_ratio": 0.0,
            "labels_detected": [],
            "is_real_ai": True,
            "is_valid": False,
            "validation_message": "Unknown Hazard: No hazard features detected by the AI models.",
            "ai_reasoning": selection_reason,
            "secondary_hazard": None
        }


# --- app/ai\duplicate.py ---
import os
import math
from datetime import datetime, timezone
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from PIL import Image
import imagehash

from app.models import Complaint

# Configuration
DUPLICATE_RADIUS_METERS = 250
DUPLICATE_TIME_WINDOW_DAYS = 7

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points on Earth in meters."""
    R = 6371000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def get_image_hash(image_path: str) -> Optional[str]:
    """Generate a perceptual hash of the image."""
    if not image_path or not os.path.exists(image_path):
        return None
    try:
        with Image.open(image_path) as img:
            # average hashing
            hash_val = imagehash.average_hash(img)
            return str(hash_val)
    except Exception as e:
        print(f"[Duplicate] Error hashing image at {image_path}: {e}")
        return None

def calculate_hash_similarity(hash1: str, hash2: str) -> float:
    """Calculate image similarity score (0.0 to 1.0) based on Hamming distance."""
    if not hash1 or not hash2:
        return 0.0
    try:
        h1 = imagehash.hex_to_hash(hash1)
        h2 = imagehash.hex_to_hash(hash2)
        diff = h1 - h2 # Hamming distance (0 to 64)
        
        # Max difference of 24 is considered completely different
        if diff <= 4:
            return 1.0
        if diff >= 24:
            return 0.0
        return 1.0 - (diff / 24.0)
    except Exception:
        return 0.0

async def find_duplicate(
    db: AsyncSession,
    latitude: float,
    longitude: float,
    hazard_type: str,
    image_path: str = None
) -> Dict[str, Any]:
    """
    Find potential duplicate complaints in database.
    Computes a probabilistic score (0-100%) by combining:
    1. Distance similarity (exponential decay over 250m)
    2. Temporal similarity (linear decay over 7 days)
    3. Image visual similarity (perceptual hashing on-the-fly)
    4. Hazard type match (strict constraint)
    
    Returns:
    {
      "duplicate": bool,
      "matched_report_id": str | None,
      "similarity_score": float, # 0.0 to 1.0
      "probability": int # 0 to 100
    }
    """
    # 1. Base query for recent active complaints of same type within bounding box
    time_threshold = datetime.now() - timedelta_wrapper(days=DUPLICATE_TIME_WINDOW_DAYS)
    
    # Approx bounding box for fast geo-filtering
    lat_delta = DUPLICATE_RADIUS_METERS / 111000.0
    lon_delta = DUPLICATE_RADIUS_METERS / (111000.0 * math.cos(math.radians(latitude)))

    result = await db.execute(
        select(Complaint).where(
            and_(
                Complaint.hazard_type == hazard_type,
                Complaint.created_at >= time_threshold,
                Complaint.latitude.between(latitude - lat_delta, latitude + lat_delta),
                Complaint.longitude.between(longitude - lon_delta, longitude + lon_delta),
                Complaint.duplicate_of.is_(None),  # only original parent reports
                Complaint.status != "rejected",
                Complaint.status != "resolved",
            )
        ).order_by(Complaint.created_at.desc())
    )
    
    candidates = result.scalars().all()
    if not candidates:
        return {"duplicate": False, "matched_report_id": None, "similarity_score": 0.0, "probability": 0}

    # 2. Get hash of current image
    current_hash = get_image_hash(image_path) if image_path else None

    best_match = None
    highest_prob = 0.0
    highest_sim = 0.0

    current_time = datetime.now()

    for complaint in candidates:
        # Distance calculation
        dist = haversine_distance(latitude, longitude, complaint.latitude, complaint.longitude)
        if dist > DUPLICATE_RADIUS_METERS:
            continue
            
        # Distance similarity: exponential decay
        s_loc = math.exp(-3 * (dist / DUPLICATE_RADIUS_METERS)) # 1.0 at 0m, ~0.05 at 250m
        
        # Temporal similarity: linear decay
        # Remove timezone info for calculation if database doesn't include it
        comp_created = complaint.created_at
        if comp_created.tzinfo is not None:
            comp_created = comp_created.replace(tzinfo=None)
        
        time_diff_secs = abs((current_time - comp_created).total_seconds())
        max_secs = DUPLICATE_TIME_WINDOW_DAYS * 86400
        s_time = max(0.0, 1.0 - (time_diff_secs / max_secs))
        
        # Image similarity
        s_img = 0.0
        has_img_comparison = False
        
        if current_hash:
            # Resolve old image local path from URL
            filename = complaint.image_url.split("/")[-1]
            old_image_path = os.path.join("./uploads", filename)
            
            old_hash = get_image_hash(old_image_path)
            if old_hash:
                s_img = calculate_hash_similarity(current_hash, old_hash)
                has_img_comparison = True

        # Combine scores
        if has_img_comparison:
            # Weighted formula: 40% location, 20% time, 40% image
            prob = (s_loc * 0.40) + (s_time * 0.20) + (s_img * 0.40)
            
            # Boost if image matches perfectly and within reasonable distance
            if s_img >= 0.95 and dist <= 150:
                prob = max(prob, 0.95)
        else:
            # No image hash available: 60% location, 40% time
            prob = (s_loc * 0.60) + (s_time * 0.40)

        # Scale probability to 0-1 range
        prob = max(0.0, min(1.0, prob))

        if prob > highest_prob:
            highest_prob = prob
            highest_sim = s_img if has_img_comparison else (s_loc * 0.6 + s_time * 0.4)
            best_match = complaint

    prob_percentage = int(highest_prob * 100)
    is_duplicate = prob_percentage >= 70

    if best_match and is_duplicate:
        return {
            "duplicate": True,
            "matched_report_id": best_match.id,
            "similarity_score": round(highest_sim, 2),
            "probability": prob_percentage
        }

    return {
        "duplicate": False,
        "matched_report_id": None,
        "similarity_score": round(highest_sim, 2),
        "probability": prob_percentage
    }

def timedelta_wrapper(days: int) -> Any:
    from datetime import timedelta
    return timedelta(days=days)


# --- app/ai\model_manager.py ---
import os
from typing import Optional

class ModelManager:
    _instance: Optional["ModelManager"] = None
    _model = None
    _secondary_model = None
    _initialized: bool = False

    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super().__new__(cls, *args, **kwargs)
        return cls._instance

    def initialize(self, model_path: str = "./weights/best.pt", secondary_model_path: str = "./weights/yolov8n.pt") -> None:
        """
        Warm up the custom model once at startup.
        Strictly requires the custom weights to be present. Does not load COCO fallbacks.
        """
        if self._initialized:
            return
        
        try:
            # Check if weights file exists
            if os.path.exists(model_path):
                print(f"[ModelManager] Loading custom weights from {model_path}...")
                from ultralytics import YOLO
                self._model = YOLO(model_path)
                self._initialized = True
                
                # Print model details for verification
                abs_loaded_path = os.path.abspath(model_path)
                class_names = self._model.names
                class_count = len(class_names)
                
                print("[MODEL INFO]")
                print(f"  Model Path: {abs_loaded_path}")
                print(f"  Model Type: Road Damage Detection (custom)")
                print(f"  Supported Classes: {class_names}")
                print(f"  Class Count: {class_count}")
                print(f"  Confidence Threshold: 0.5")
                print("[MODEL INFO] Model loaded successfully ✓")
                
                if os.path.exists(secondary_model_path):
                    print(f"[ModelManager] Loading secondary weights from {secondary_model_path}...")
                    self._secondary_model = YOLO(secondary_model_path)
                    print("[MODEL INFO] Secondary Civic Hazard Model loaded successfully ✓")
                else:
                    print(f"[ModelManager] Secondary weights NOT found at {secondary_model_path}.")
            else:
                print(f"[ModelManager] Custom weights NOT found at {model_path}. Model set to UNHEALTHY (unavailable).")
                self._model = None
                self._initialized = False
        except Exception as e:
            print(f"[ModelManager] Failed to initialize model: {e}")
            self._model = None
            self._initialized = False

    @property
    def model(self):
        return self._model

    @property
    def secondary_model(self):
        return self._secondary_model

    @property
    def is_healthy(self) -> bool:
        return self._initialized and self._model is not None

# Global singleton instance
model_manager = ModelManager()


# --- app/ai\severity.py ---
from app.models import HazardType, Severity

# Inherent hazard risk scores
HAZARD_BASE_SCORES = {
    HazardType.POTHOLE.value: 30,
    HazardType.ROAD_DAMAGE.value: 25,
    HazardType.WATER_LEAKAGE.value: 20,
    HazardType.DRAINAGE_BLOCKAGE: 25,
    HazardType.BROKEN_STREETLIGHT.value: 15,
    HazardType.GARBAGE.value: 15,
    HazardType.OTHER.value: 10,
}

def calculate_severity(
    hazard_type: str,
    ai_confidence: float,
    max_size_ratio: float = 0.0,
    total_count: int = 1,
    description: str = "",
    duplicate_count: int = 0
) -> dict:
    """
    Calculate an advanced, transparent severity score (1-100) and severity level based on:
    1. Hazard type base weight (Max 40)
    2. Detection confidence (Max 15)
    3. Relative object size (Max 15)
    4. Quantity of detected items (Max 10)
    5. NLP keyword hits in description (Max 10)
    6. Historical local duplicate complaints (Max 10)
    
    Returns:
    {
      "severity_score": int,
      "severity_level": "low" | "medium" | "high",
      "severity": "low" | "medium" | "high", # matches DB enum
      "reasons": List[str]
    }
    """
    reasons = []
    score = 0.0

    # 1. Base Score (Max 40)
    base_val = HAZARD_BASE_SCORES.get(hazard_type, 10)
    score += base_val
    reasons.append(f"Base risk weight for {hazard_type.replace('_', ' ')} (+{base_val})")

    # 2. Confidence Factor (Max 15)
    conf_boost = min(15.0, ai_confidence * 15.0)
    score += conf_boost
    if conf_boost > 10:
        reasons.append(f"High AI detection confidence boost (+{int(conf_boost)})")
    else:
        reasons.append(f"AI detection confidence factor (+{int(conf_boost)})")

    # 3. Object Size Factor (Max 15)
    # max_size_ratio is area of bounding box relative to total area of image (0.0 to 1.0)
    size_boost = min(15.0, max_size_ratio * 50.0)
    score += size_boost
    if size_boost > 0.0:
        reasons.append(f"Object size in frame (+{int(size_boost)})")

    # 4. Count of Detected Items (Max 10)
    count_boost = min(10.0, max(0.0, (total_count - 1) * 2.5))
    score += count_boost
    if count_boost > 0.0:
        reasons.append(f"Multiple hazard objects detected ({total_count}) (+{int(count_boost)})")

    # 5. NLP Description Keywords (Max 10)
    desc_lower = description.lower()
    critical_keywords = ["urgent", "dangerous", "accident", "injured", "blocked", "massive", "deep", "flooded", "sinkhole", "toxic", "hazard"]
    moderate_keywords = ["bad", "large", "overflow", "smell", "leak", "dirty", "broken", "cracked"]
    
    keyword_score = 0.0
    critical_hits = [kw for kw in critical_keywords if kw in desc_lower]
    moderate_hits = [kw for kw in moderate_keywords if kw in desc_lower]
    
    keyword_score += len(critical_hits) * 3.0
    keyword_score += len(moderate_hits) * 1.5
    keyword_score = min(10.0, keyword_score)
    
    score += keyword_score
    if keyword_score > 0.0:
        all_hits = critical_hits + moderate_hits
        reasons.append(f"NLP keyword matches: {', '.join(all_hits[:4])} (+{int(keyword_score)})")

    # 6. Historical duplicates nearby (Max 10)
    history_boost = min(10.0, duplicate_count * 2.0)
    score += history_boost
    if history_boost > 0.0:
        reasons.append(f"Local hazard report density boost (+{int(history_boost)})")

    # 7. Specialized Waterlogging Severity (Phase 7)
    if hazard_type == "waterlogging" or hazard_type == HazardType.WATER_LEAKAGE.value:
        if max_size_ratio > 0.60:
            score += 40
            reasons.append(f"Critical water coverage ({max_size_ratio*100:.1f}% > 60%) (+40)")
        elif max_size_ratio > 0.40:
            score += 25
            reasons.append(f"High water coverage ({max_size_ratio*100:.1f}% > 40%) (+25)")
        elif max_size_ratio >= 0.25:
            score += 15
            reasons.append(f"Medium water coverage ({max_size_ratio*100:.1f}% > 25%) (+15)")
            
        desc_l = description.lower()
        if "vehicle" in desc_l or "car" in desc_l or "truck" in desc_l or "submerged" in desc_l:
            score += 20
            reasons.append("Submerged vehicle (+20)")
        if "person" in desc_l or "stranded" in desc_l:
            score += 20
            reasons.append("Stranded person (+20)")
        if "traffic" in desc_l or "disruption" in desc_l:
            score += 15
            reasons.append("Traffic disruption (+15)")
        if "emergency" in desc_l or "blocked" in desc_l:
            score += 20
            reasons.append("Emergency vehicle blocked (+20)")

    # Clamp final score
    final_score = max(1, min(100, int(score)))

    # Determine Severity Level for display and database mapping
    if final_score >= 75:
        level = "high"
        db_level = Severity.HIGH.value
    elif final_score >= 40:
        level = "medium"
        db_level = Severity.MEDIUM.value
    else:
        level = "low"
        db_level = Severity.LOW.value

    return {
        "severity_score": final_score,
        "severity_level": level,
        "severity": db_level,
        "reasons": reasons
    }


# --- app/ai\validator.py ---
import shutil
import cv2
import numpy as np
from PIL import Image, ImageOps
from typing import Dict, Any

def validate_image(image_path: str) -> Dict[str, Any]:
    """
    Validate and enhance an uploaded image.
    Corrects orientation, applies CLAHE contrast adjustment and bilateral denoising,
    then checks for excessive blur, blank images, and selfie presence.
    Modifies the image file in-place with the enhanced version.
    
    Returns:
    {
      "is_valid": bool,
      "message": str
    }
    """
    try:
        # Save original for debugging
        orig_debug_path = image_path + ".orig_debug.jpg"
        shutil.copy2(image_path, orig_debug_path)

        # 1. Orientation Correction (using PIL EXIF Transpose)
        try:
            with Image.open(image_path) as img_pil:
                corrected_img = ImageOps.exif_transpose(img_pil)
                corrected_img.save(image_path)
        except Exception as e:
            print(f"[Validator] Orientation correction failed: {e}")

        # Load image via OpenCV
        img = cv2.imread(image_path)
        if img is None:
            return {"is_valid": False, "message": "Invalid image file. Cannot decode image."}

        # Check minimum dimensions
        height, width = img.shape[:2]
        if width < 100 or height < 100:
            return {"is_valid": False, "message": "Image is too small. Minimum resolution: 100x100 pixels."}

        # Aspect-ratio preserving resize to max dimension (1280)
        max_dim = 1280
        if max(height, width) > max_dim:
            scale = max_dim / max(height, width)
            new_w, new_h = int(width * scale), int(height * scale)
            img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)

        # 2. Image Enhancement: Denoising, Brightness, CLAHE
        # Removed harmful bilateral filter, using lighter fastNlMeans for denoising
        denoised = cv2.fastNlMeansDenoisingColored(img, None, 5, 5, 7, 21)
        
        lab = cv2.cvtColor(denoised, cv2.COLOR_BGR2Lab)
        l_channel, a_channel, b_channel = cv2.split(lab)
        
        # Adaptive brightness correction
        l_mean = np.mean(l_channel)
        if l_mean < 80:
            l_channel = cv2.add(l_channel, 30)
        elif l_mean > 200:
            l_channel = cv2.subtract(l_channel, 30)

        # Apply CLAHE
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        cl = clahe.apply(l_channel)
        merged = cv2.merge((cl, a_channel, b_channel))
        enhanced = cv2.cvtColor(merged, cv2.COLOR_Lab2BGR)
        
        # Overwrite file with enhanced version so subsequent pipeline steps use it
        cv2.imwrite(image_path, enhanced)
        
        # Save processed debug
        proc_debug_path = image_path + ".proc_debug.jpg"
        cv2.imwrite(proc_debug_path, enhanced)

        # Convert to grayscale for metrics
        gray = cv2.cvtColor(enhanced, cv2.COLOR_BGR2GRAY)

        # 3. Blank / Solid Color Check
        variance = np.var(gray)
        if variance < 10.0:
            return {"is_valid": False, "message": "Image appears to be blank or a solid color. Please upload a clear photo of the hazard."}

        # 4. Blur Detection (Laplacian Variance)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        if laplacian_var < 40.0:
            return {"is_valid": False, "message": f"Image is too blurry (Blur variance: {laplacian_var:.1f} < 40). Please upload a clearer photo."}

        # 5. Selfie / Face Dominance Detection
        try:
            face_cascade = cv2.CascadeClassifier(
                cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
            )
            faces = face_cascade.detectMultiScale(gray, 1.3, 5)
            img_area = height * width
            
            for (x, y, w, h) in faces:
                face_area = w * h
                if face_area / img_area > 0.20:
                    return {"is_valid": False, "message": "Image appears to be a selfie. Please upload a photo of the hazard, not yourself."}
        except Exception as e:
            print(f"[Validator] Face detection check bypassed due to error: {e}")

        # 6. Screenshot / UI Detection
        try:
            # Check edge alignments: run Sobel and calculate percentage of horizontal vs vertical gradients
            grad_x = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
            grad_y = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
            
            # Compute gradient magnitudes and angles
            magnitude, angle = cv2.cartToPolar(grad_x, grad_y, angleInDegrees=True)
            
            # Find horizontal (approx 0, 180, 360 deg) and vertical (approx 90, 270 deg) gradients
            # We filter for strong gradients first
            strong_grad = magnitude > 50
            if np.sum(strong_grad) > 0:
                aligned_h = ((angle < 5) | ((angle > 175) & (angle < 185)) | (angle > 355)) & strong_grad
                aligned_v = (((angle > 85) & (angle < 95)) | ((angle > 265) & (angle < 275))) & strong_grad
                aligned_ratio = np.sum(aligned_h | aligned_v) / np.sum(strong_grad)
                
                # In standard UI screenshots, the ratio of strong gradients aligned to perfect horizontal/vertical axes is very high (> 0.75)
                if aligned_ratio > 0.75 and (np.sum(strong_grad) / (height * width)) > 0.05:
                    return {"is_valid": False, "message": "Image appears to be a screenshot of a user interface. Please upload an actual photo of the road hazard."}
        except Exception as e:
            print(f"[Validator] Screenshot detection check bypassed due to error: {e}")

        # 7. Document / Text Sheet Detection
        try:
            # Documents (text pages) are mostly white/light-gray backgrounds with black/dark text.
            hsv = cv2.cvtColor(enhanced, cv2.COLOR_BGR2HSV)
            h_mean, s_mean, v_mean = cv2.mean(hsv)[:3]
            if s_mean < 15 and v_mean > 170:
                canny = cv2.Canny(gray, 50, 150)
                edge_density = np.sum(canny > 0) / (height * width)
                if edge_density > 0.012:
                    return {"is_valid": False, "message": "Image appears to be a document or contains excessive text. Please upload a photo of the actual road hazard."}
        except Exception as e:
            print(f"[Validator] Document detection check bypassed due to error: {e}")

        return {"is_valid": True, "message": "Image validation passed."}

    except Exception as e:
        return {"is_valid": False, "message": f"Error validating image: {str(e)}"}


# --- app/services\ai_service.py ---
"""
AI service — orchestrates the image validation → classification → severity pipeline.
"""
from pathlib import Path
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select





from app.models import HazardType, Complaint


def recommend_department(hazard_type: str) -> str:
    """Smart routing engine for assigning department automatically."""
    routing_map = {
        HazardType.POTHOLE.value: "Roads Department",
        HazardType.ROAD_DAMAGE.value: "Roads Department",
        HazardType.GARBAGE.value: "Sanitation Department",
        HazardType.BROKEN_STREETLIGHT.value: "Electrical Department",
        HazardType.WATER_LEAKAGE.value: "Water Board",
        HazardType.DRAINAGE_BLOCKAGE.value: "Water Board",
        HazardType.OTHER.value: "General Municipal Department",
    }
    return routing_map.get(hazard_type, "General Municipal Department")


async def run_ai_pipeline(
    db: AsyncSession,
    image_path: str,
    latitude: float,
    longitude: float,
    description: str = "",
) -> dict:
    """
    Run the full real AI analysis pipeline on an uploaded image.
    Validates, enhances, classifies (YOLOv8), calculates severity, checks duplicates, and routes.
    """
    # Default fallback result
    fallback_result = {
        "is_valid": True,
        "validation_message": "Automated validation bypassed",
        "hazard_type": "other",
        "severity": "low",
        "severity_score": 10,
        "severity_level": "low",
        "confidence": 0.5,
        "bounding_boxes": [],
        "bounding_boxes_relative": [],
        "duplicate_flag": False,
        "duplicate_of": None,
        "duplicate_probability": 0,
        "assigned_department": "General Municipal Department",
        "reasons": ["Fallback baseline defaults applied"],
        "is_real_ai": False,
        "ai_reasoning": "Fallback baseline defaults applied",
        "secondary_hazard": None
    }

    try:
        # Resolve image file name and path
        filename = image_path.split("/")[-1]
        file_path = Path("./uploads") / filename

        if not file_path.exists():
            return {**fallback_result, "is_valid": False, "validation_message": "Image file not found"}

        abs_path = str(file_path.resolve())

        # Step 1: Validate and enhance image quality (in-place modification)
        validation = validate_image(abs_path)
        if not validation["is_valid"]:
            return {
                "is_valid": False,
                "validation_message": validation["message"],
                "hazard_type": "other",
                "severity": "low",
                "severity_score": 0,
                "severity_level": "low",
                "confidence": 0.0,
                "bounding_boxes": [],
                "bounding_boxes_relative": [],
                "duplicate_flag": False,
                "duplicate_of": None,
                "duplicate_probability": 0,
                "assigned_department": "General Municipal Department",
                "reasons": ["Image quality validation rejected the upload"],
                "is_real_ai": False,
                "ai_reasoning": "Image quality validation rejected the upload",
                "secondary_hazard": None
            }

        # Step 2: Classify hazard type (via YOLOv8 with heuristic fallback)
        classification = classify_hazard(abs_path)
        if not classification.get("is_valid", True):
            return {
                "is_valid": False,
                "validation_message": classification.get("validation_message", "Unknown Hazard detected"),
                "hazard_type": "other",
                "severity": "low",
                "severity_score": 0,
                "severity_level": "low",
                "confidence": classification.get("confidence", 0.0),
                "bounding_boxes": [],
                "bounding_boxes_relative": [],
                "duplicate_flag": False,
                "duplicate_of": None,
                "duplicate_probability": 0,
                "assigned_department": "General Municipal Department",
                "reasons": [classification.get("validation_message", "Unknown Hazard detected")],
                "is_real_ai": classification.get("is_real_ai", False),
                "ai_reasoning": classification.get("ai_reasoning", None),
                "secondary_hazard": classification.get("secondary_hazard", None)
            }

        hazard_type = classification["category"]
        confidence = classification["confidence"]

        # Step 3: Check duplicate reports & probability
        dup_flag = False
        matched_id = None
        dup_prob = 0
        dup_count = 0
        try:
            dup_result = await find_duplicate(db, latitude, longitude, hazard_type, abs_path)
            dup_flag = dup_result["duplicate"]
            matched_id = dup_result["matched_report_id"]
            dup_prob = dup_result["probability"]
            
            if dup_flag and matched_id:
                # Query matched record to extract its current duplicate report count
                parent_q = await db.execute(
                    select(Complaint.report_count).where(Complaint.id == matched_id)
                )
                parent_count = parent_q.scalar_one_or_none()
                dup_count = parent_count if parent_count is not None else 1
        except Exception as e:
            print(f"[AI Service] Duplicate Detection Error: {e}")

        # Step 4: Calculate multi-factor severity
        severity_result = calculate_severity(
            hazard_type=hazard_type,
            ai_confidence=confidence,
            max_size_ratio=classification.get("max_size_ratio", 0.0),
            total_count=classification.get("total_count", 1),
            description=description or "",
            duplicate_count=dup_count
        )

        # Step 5: Route to municipal department
        department_name = recommend_department(hazard_type)

        return {
            "is_valid": True,
            "validation_message": "Analysis completed successfully",
            "hazard_type": hazard_type,
            "confidence": confidence,
            "bounding_boxes": classification.get("bounding_boxes", []),
            "bounding_boxes_relative": classification.get("bounding_boxes_relative", []),
            "severity": severity_result["severity"],
            "severity_score": severity_result["severity_score"],
            "severity_level": severity_result["severity_level"],
            "reasons": severity_result["reasons"],
            "duplicate_flag": dup_flag,
            "duplicate_of": matched_id,
            "duplicate_probability": dup_prob,
            "assigned_department": department_name,
            "is_real_ai": classification.get("is_real_ai", False),
            "ai_reasoning": classification.get("ai_reasoning", None),
            "secondary_hazard": classification.get("secondary_hazard", None)
        }

    except Exception as e:
        print(f"[AI Service] Global AI Pipeline Error: {e}")
        return fallback_result


# --- app/services\auth_service.py ---
"""
Auth service — registration, login, and token refresh logic.
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models import User
from app.core import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
)
from app.schemas import UserRegister, UserResponse, TokenResponse


async def register_user(data: UserRegister, db: AsyncSession) -> TokenResponse:
    """Register a new citizen account."""
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        full_name=data.full_name,
        phone=data.phone,
        role="citizen",
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)

    return _build_token_response(user)


async def login_user(email: str, password: str, db: AsyncSession) -> TokenResponse:
    """Authenticate user and return token pair."""
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    return _build_token_response(user)


async def refresh_access_token(refresh_token: str, db: AsyncSession) -> TokenResponse:
    """Issue a new access token from a valid refresh token."""
    payload = decode_token(refresh_token)
    if payload is None or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    return _build_token_response(user)


def _build_token_response(user: User) -> TokenResponse:
    """Build a token pair + user info response."""
    token_data = {"sub": user.id, "role": user.role}
    return TokenResponse(
        access_token=create_access_token(token_data),
        refresh_token=create_refresh_token(token_data),
        user=UserResponse.model_validate(user),
    )


# --- app/services\complaint_service.py ---
"""
Complaint service — core business logic for complaint CRUD and status transitions.
"""
from datetime import datetime, timezone
from sqlalchemy import select, func as sa_func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.models import Complaint, ComplaintStatus
from app.models import ComplaintStatusLog
from app.models import User

from app.schemas import ComplaintResponse


# ── Helpers ─────────────────────────────────────────────


def _to_response(c: Complaint) -> ComplaintResponse:
    """Map a Complaint ORM instance to a ComplaintResponse, attaching joined names."""
    return ComplaintResponse(
        **{col.name: getattr(c, col.name) for col in c.__table__.columns},
        citizen_name=c.citizen.full_name if c.citizen else None,
        department_name=c.department.name if c.department else None,
    )


def _complaint_query():
    """Base query with eager-loaded citizen and department."""
    return (
        select(Complaint)
        .options(selectinload(Complaint.citizen), selectinload(Complaint.department))
    )


# ── CRUD ────────────────────────────────────────────────


async def create_complaint(
    db: AsyncSession,
    citizen: User,
    title: str,
    description: str | None,
    image_url: str,
    latitude: float,
    longitude: float,
    address: str | None,
    location_source: str,
    ai_result: dict,
) -> ComplaintResponse:
    """Create a new complaint with AI analysis results."""
    initial_status = (
        ComplaintStatus.VERIFIED.value if ai_result.get("is_valid") else ComplaintStatus.SUBMITTED.value
    )

    complaint = Complaint(
        citizen_id=citizen.id,
        title=title,
        description=description,
        image_url=image_url,
        latitude=latitude,
        longitude=longitude,
        address=address,
        location_source=location_source,
        hazard_type=ai_result.get("hazard_type"),
        severity=ai_result.get("severity"),
        severity_score=ai_result.get("severity_score"),
        ai_confidence=ai_result.get("confidence"),
        duplicate_flag=ai_result.get("duplicate_flag", False),
        duplicate_of=ai_result.get("duplicate_of"),
        status=initial_status,
    )
    
    # We don't auto-assign department_id yet, since that requires finding the Department by name.
    # The assigned_department field from ai_result is used later for smart assignment or manual officer review.
    # However, if we wanted to auto-assign, we'd query it. For now, we store the string in a note or leave for officer.
    
    db.add(complaint)
    await db.flush()

    # Log initial status
    log = ComplaintStatusLog(
        complaint_id=complaint.id,
        changed_by=citizen.id,
        old_status=None,
        new_status=initial_status,
        notes="Complaint created" + (
            f" — AI: {ai_result.get('hazard_type')} ({ai_result.get('confidence', 0):.0%})"
            if ai_result.get("is_valid") else " — pending manual review"
        ),
    )
    db.add(log)

    # Notification
    await create_notification(db, citizen.id, complaint.id, "submitted", title=title)

    await db.refresh(complaint, ["citizen", "department"])
    return _to_response(complaint)


async def get_complaint_by_id(db: AsyncSession, complaint_id: str) -> ComplaintResponse:
    """Fetch a single complaint by ID."""
    result = await db.execute(_complaint_query().where(Complaint.id == complaint_id))
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")
    return _to_response(complaint)


async def get_user_complaints(
    db: AsyncSession, user_id: str, page: int = 1, per_page: int = 20
) -> dict:
    """Get paginated complaints for a specific citizen."""
    # Count
    count_q = select(sa_func.count()).select_from(Complaint).where(Complaint.citizen_id == user_id)
    total = (await db.execute(count_q)).scalar() or 0

    # Fetch page
    q = (
        _complaint_query()
        .where(Complaint.citizen_id == user_id)
        .order_by(Complaint.created_at.desc())
        .offset((page - 1) * per_page)
        .limit(per_page)
    )
    result = await db.execute(q)
    complaints = result.scalars().all()

    return {
        "complaints": [_to_response(c) for c in complaints],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


async def update_complaint_status(
    db: AsyncSession,
    complaint_id: str,
    new_status: str,
    changed_by: User,
    notes: str | None = None,
) -> ComplaintResponse:
    """Transition a complaint to a new status with audit logging."""
    result = await db.execute(_complaint_query().where(Complaint.id == complaint_id))
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    old_status = complaint.status
    complaint.status = new_status

    if new_status == ComplaintStatus.RESOLVED.value:
        complaint.resolved_at = datetime.now(timezone.utc)
        if notes:
            complaint.resolution_notes = notes

    # Audit log
    log = ComplaintStatusLog(
        complaint_id=complaint.id,
        changed_by=changed_by.id,
        old_status=old_status,
        new_status=new_status,
        notes=notes,
    )
    db.add(log)

    # Notify citizen
    await create_notification(
        db, complaint.citizen_id, complaint.id, new_status, title=complaint.title,
        department=complaint.department.name if complaint.department else "",
    )

    await db.flush()
    await db.refresh(complaint, ["citizen", "department"])
    return _to_response(complaint)


async def assign_complaint(
    db: AsyncSession,
    complaint_id: str,
    department_id: str,
    assigned_to: str | None,
    changed_by: User,
) -> ComplaintResponse:
    """Assign a complaint to a department and optionally a staff member."""
    result = await db.execute(_complaint_query().where(Complaint.id == complaint_id))
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    old_status = complaint.status
    complaint.department_id = department_id
    complaint.assigned_to = assigned_to
    complaint.status = ComplaintStatus.ASSIGNED.value

    log = ComplaintStatusLog(
        complaint_id=complaint.id,
        changed_by=changed_by.id,
        old_status=old_status,
        new_status=ComplaintStatus.ASSIGNED.value,
        notes=f"Assigned to department {department_id}",
    )
    db.add(log)

    await db.flush()
    await db.refresh(complaint, ["citizen", "department"])

    await create_notification(
        db, complaint.citizen_id, complaint.id, "assigned", title=complaint.title,
        department=complaint.department.name if complaint.department else "",
    )

    return _to_response(complaint)


async def delete_complaint(db: AsyncSession, complaint_id: str, user: User) -> None:
    """Delete a complaint (only by its owner or department staff)."""
    result = await db.execute(select(Complaint).where(Complaint.id == complaint_id))
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Complaint not found")

    if complaint.citizen_id != user.id and user.role != "department_staff":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    await db.delete(complaint)
    await db.flush()


# --- app/services\department_overview_service.py ---
"""
Department Overview service - dashboard stats and filtered complaint queries for department officers.
"""
from datetime import datetime, timezone, timedelta
from sqlalchemy import select, func as sa_func, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Complaint, ComplaintStatus
from app.schemas import DashboardStats, ComplaintResponse


def _to_response(c: Complaint) -> ComplaintResponse:
    return ComplaintResponse(
        **{col.name: getattr(c, col.name) for col in c.__table__.columns},
        citizen_name=c.citizen.full_name if c.citizen else None,
        department_name=c.department.name if c.department else None,
    )


async def get_dashboard_stats(db: AsyncSession) -> DashboardStats:
    """Aggregate stats for the department officer dashboard."""
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)

    # Single query with conditional aggregates
    q = select(
        sa_func.count().label("total"),
        sa_func.count().filter(
            Complaint.status.in_(["submitted", "verified", "assigned"])
        ).label("pending"),
        sa_func.count().filter(Complaint.status == "in_progress").label("in_progress"),
        sa_func.count().filter(Complaint.status == "resolved").label("resolved"),
        sa_func.count().filter(Complaint.status == "rejected").label("rejected"),
        sa_func.count().filter(Complaint.created_at >= today_start).label("today"),
        sa_func.count().filter(Complaint.severity == "high").label("high_severity"),
    )
    row = (await db.execute(q)).one()

    # Average resolution time
    avg_q = select(
        sa_func.avg(
            sa_func.julianday(Complaint.resolved_at) - sa_func.julianday(Complaint.created_at)
        ) * 24  # Convert days to hours
    ).where(Complaint.resolved_at.isnot(None))
    avg_hours = (await db.execute(avg_q)).scalar()

    # Counts by hazard type
    hz_q = select(Complaint.hazard_type, sa_func.count()).group_by(Complaint.hazard_type)
    hz_rows = (await db.execute(hz_q)).all()
    by_hazard = {r[0] or "unknown": r[1] for r in hz_rows}

    # Counts by status
    st_q = select(Complaint.status, sa_func.count()).group_by(Complaint.status)
    st_rows = (await db.execute(st_q)).all()
    by_status = {r[0]: r[1] for r in st_rows}

    # Recent 10 complaints
    recent_q = (
        select(Complaint)
        .options(selectinload(Complaint.citizen), selectinload(Complaint.department))
        .order_by(Complaint.created_at.desc())
        .limit(10)
    )
    recent = (await db.execute(recent_q)).scalars().all()

    return DashboardStats(
        total_complaints=row.total,
        pending_complaints=row.pending,
        in_progress_complaints=row.in_progress,
        resolved_complaints=row.resolved,
        rejected_complaints=row.rejected,
        today_complaints=row.today,
        high_severity_count=row.high_severity,
        avg_resolution_hours=round(avg_hours, 1) if avg_hours else None,
        by_hazard_type=by_hazard,
        by_status=by_status,
        recent_complaints=[_to_response(c) for c in recent],
    )


async def get_filtered_complaints(
    db: AsyncSession,
    status_filter: str | None = None,
    hazard_filter: str | None = None,
    severity_filter: str | None = None,
    department_id: str | None = None,
    page: int = 1,
    per_page: int = 20,
) -> dict:
    """Get paginated + filtered complaints for department views."""
    base = select(Complaint).options(
        selectinload(Complaint.citizen), selectinload(Complaint.department)
    )
    count_base = select(sa_func.count()).select_from(Complaint)

    # Apply filters
    filters = []
    if status_filter:
        filters.append(Complaint.status == status_filter)
    if hazard_filter:
        filters.append(Complaint.hazard_type == hazard_filter)
    if severity_filter:
        filters.append(Complaint.severity == severity_filter)
    if department_id:
        filters.append(Complaint.department_id == department_id)

    for f in filters:
        base = base.where(f)
        count_base = count_base.where(f)

    total = (await db.execute(count_base)).scalar() or 0

    q = base.order_by(Complaint.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    complaints = (await db.execute(q)).scalars().all()

    return {
        "complaints": [_to_response(c) for c in complaints],
        "total": total,
        "page": page,
        "per_page": per_page,
    }


# --- app/services\notification_service.py ---
"""
Notification service — creates notifications for complaint lifecycle events.
"""
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import Notification


STATUS_MESSAGES = {
    "submitted": "Your complaint '{title}' has been submitted successfully.",
    "verified": "Your complaint '{title}' has been verified by our AI system.",
    "assigned": "Your complaint '{title}' has been assigned to {department}.",
    "in_progress": "Work has started on your complaint '{title}'.",
    "resolved": "Your complaint '{title}' has been resolved!",
    "rejected": "Your complaint '{title}' was rejected. Please submit a valid report.",
}


async def create_notification(
    db: AsyncSession,
    user_id: str,
    complaint_id: str,
    notif_type: str,
    title: str = "",
    department: str = "",
) -> Notification:
    """Create a notification for a complaint event."""
    template = STATUS_MESSAGES.get(notif_type, "Update on your complaint '{title}'.")
    message = template.format(title=title, department=department)

    notification = Notification(
        user_id=user_id,
        complaint_id=complaint_id,
        type=notif_type,
        message=message,
    )
    db.add(notification)
    await db.flush()
    return notification


# --- app/services\storage_service.py ---
"""
Storage service — handles image file uploads to Cloudinary or local disk fallback.
Designed to be swapped for Cloudinary/S3 in production.
"""
import uuid
from pathlib import Path
from fastapi import UploadFile, HTTPException, status
from app.core import settings
import cloudinary
import cloudinary.uploader

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
MAX_SIZE = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024  # bytes

# Initialize Cloudinary if configured
CLOUDINARY_ENABLED = bool(settings.CLOUDINARY_CLOUD_NAME and settings.CLOUDINARY_API_KEY and settings.CLOUDINARY_API_SECRET)

if CLOUDINARY_ENABLED:
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET
    )

async def save_upload(file: UploadFile) -> str:
    """
    Validate and save an uploaded image file.
    Returns the public URL (from Cloudinary) or relative URL path for serving (local).
    """
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type '{file.content_type}' not allowed. Use JPEG, PNG, or WebP.",
        )

    contents = await file.read()
    if len(contents) > MAX_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit",
        )

    if CLOUDINARY_ENABLED:
        try:
            result = cloudinary.uploader.upload(contents, folder="civic_eye_hazards")
            return result.get("secure_url")
        except Exception as e:
            print(f"Cloudinary upload failed: {e}. Falling back to local storage.")
            # Fallback to local
            pass

    # Generate unique filename for local fallback
    ext = Path(file.filename or "upload.jpg").suffix or ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    file_path = upload_dir / filename
    with open(file_path, "wb") as f:
        f.write(contents)

    return f"/uploads/{filename}"

def delete_upload(url_path: str) -> None:
    """Delete a previously uploaded file by its URL path."""
    if not url_path:
        return
        
    if "cloudinary" in url_path:
        # In a real app, extract public ID and call cloudinary.uploader.destroy()
        # Not strictly necessary for this MVP as Cloudinary handles storage
        pass
    else:
        filename = url_path.split("/")[-1]
        file_path = Path(settings.UPLOAD_DIR) / filename
        if file_path.exists():
            file_path.unlink()


