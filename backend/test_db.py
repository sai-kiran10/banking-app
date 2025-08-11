from sqlalchemy import create_engine, MetaData, Table, Column, Integer, String, select, insert, update, delete
from sqlalchemy.exc import SQLAlchemyError

DATABASE_URL = "mysql+pymysql://root:saikiran@localhost:3306/banking_db"

engine = create_engine(DATABASE_URL)
metadata = MetaData()

# Define a test table
test_table = Table(
    'test_table', metadata,
    Column('id', Integer, primary_key=True, autoincrement=True),
    Column('name', String(50)),
)

def main():
    try:
        with engine.connect() as conn:
    # Begin transaction
            with conn.begin():
                # Insert data
                insert_stmt = insert(test_table).values(name='Alice')
                result = conn.execute(insert_stmt)
                inserted_id = result.inserted_primary_key[0]
                print(f"Inserted record with id: {inserted_id}")

                # Query data
                select_stmt = select(test_table)
                result = conn.execute(select_stmt)
                print("Query results:")
                for row in result:
                    print(row)

                # Update data
                update_stmt = update(test_table).where(test_table.c.id == inserted_id).values(name='Alice Updated')
                result = conn.execute(update_stmt)
                print(f"Updated rows: {result.rowcount}")

                # Query updated data
                result = conn.execute(select_stmt)
                print("Query updated results:")
                for row in result:
                    print(row)

                # Delete data
                delete_stmt = delete(test_table).where(test_table.c.id == inserted_id)
                result = conn.execute(delete_stmt)
                print(f"Deleted rows: {result.rowcount}")

                # Final query
                result = conn.execute(select_stmt)
                print("Final query results after deletion:")
                for row in result:
                    print(row)


    except SQLAlchemyError as e:
        print("An error occurred:", e)

if __name__ == "__main__":
    main()
