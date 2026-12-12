from database import test_supabase_connection

try:
    result = test_supabase_connection()

    print("✓ Supabase connection successful")
    print("Response:", result)

except Exception as e:
    print("✗ Supabase connection failed")
    print("Error:", e)