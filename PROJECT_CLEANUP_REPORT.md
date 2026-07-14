# PROJECT_CLEANUP_REPORT

## REQUIRED FILES
* `c:\iomp\backend\` (core application logic, models, services)
* `c:\iomp\frontend\` (core React UI)
* `c:\iomp\.venv\` (active Python environment)
* `c:\iomp\backend\weights\best.pt` (unified YOLOv8 model)
* `c:\iomp\backend\civic_eye.db` (primary SQLite database)
* `c:\iomp\start.bat` (startup script)
* `c:\iomp\prd.md`, `c:\iomp\README.md`, `c:\iomp\techstack.md` (project documentation)
* Original user uploaded complaint images in `backend/uploads/`

## SAFE TO DELETE (Moved to Backup)
* `c:\iomp\florence_poc\` (Abandoned Florence-2 experiment directory)
* `c:\iomp\temp_unzip\` (Temporary extraction directory)
* `c:\iomp\backend\venv\` (Duplicate/obsolete Python environment)
* `c:\iomp\civic-eye-project.zip` (Old outdated project zip)
* `c:\iomp\CivicEye_Project.zip` (Temporary export zip)
* `c:\iomp\project_files.txt` (Old text file listing)
* `c:\iomp\backend\weights\best_old.pt` (Deprecated model weight)
* `c:\iomp\backend\weights\yolov8n.pt` (Unused base model weight)
* `c:\iomp\test_e2e.py` (Temporary test script)
* `c:\iomp\test_reg.py` (Temporary diagnostic script)
* `c:\iomp\backend\fix_api.py` (Temporary patch script)
* `c:\iomp\backend\hybrid_validation.py` (Obsolete experiment script)
* `c:\iomp\backend\patch_services.py` (Temporary patch script)
* `c:\iomp\backend\run_test.py` (Temporary test script)
* `c:\iomp\backend\threshold_eval.py` (Temporary evaluation script)
* All `*.orig_debug.jpg` and `*.proc_debug.jpg` files in `backend/uploads/` (Temporary debug images)

## REVIEW REQUIRED
* `.vscode/` (Developer IDE settings — preserving for now)

## ESTIMATED SIZE SAVED
~1.2 GB (Removing duplicate venv, old weights, and large zip files).
