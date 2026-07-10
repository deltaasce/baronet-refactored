from kfp import dsl
from kfp.v2 import compiler

@dsl.component(
    base_image="python:3.9",
    packages_to_install=["google-cloud-storage", "pandas", "tensorflow"]
)
def fetch_data_op(dataset_path: str) -> str:
    print(f"Fetching data to {dataset_path}")
    return dataset_path

@dsl.component(
    base_image="gcr.io/baronet-project/baronet-training:latest"
)
def train_model_op(dataset_path: str, model_output_path: str) -> str:
    import subprocess
    print("Training model...")
    # Assuming the container has the code in /app
    subprocess.run(["python", "/app/src/train.py"], check=True)
    subprocess.run(["python", "/app/src/export_tflite.py"], check=True)
    return model_output_path

@dsl.component(
    base_image="python:3.9",
    packages_to_install=["google-cloud-aiplatform"]
)
def deploy_model_op(model_path: str, project: str, region: str):
    print(f"Deploying model from {model_path}")
    pass

@dsl.pipeline(
    name="baronet-training-pipeline",
    description="Pipeline to train and deploy BaroNet model"
)
def baronet_pipeline(
    project: str = 'baronet-project',
    region: str = 'us-central1',
    dataset_path: str = '/gcs/bucket/training_data.csv',
    model_output_path: str = '/gcs/bucket/models'
):
    fetch_task = fetch_data_op(dataset_path=dataset_path)
    train_task = train_model_op(
        dataset_path=fetch_task.output,
        model_output_path=model_output_path
    )
    deploy_task = deploy_model_op(
        model_path=train_task.output,
        project=project,
        region=region
    )

if __name__ == '__main__':
    compiler.Compiler().compile(
        pipeline_func=baronet_pipeline,
        package_path='baronet_pipeline.json'
    )
