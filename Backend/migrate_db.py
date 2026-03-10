from database import Database

# Run migration to add offer letter columns to existing database
db = Database()
db.migrate_internships_add_offer_letter_columns()
print("Migration completed successfully!")
print("Added columns: state, offer_letter_url, signed_offer_url, offer_generated_at, signed_uploaded_at, activated_at")
