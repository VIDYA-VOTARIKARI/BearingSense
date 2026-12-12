import torch
import numpy as np
from captum.attr import IntegratedGradients

from backend.config import CHANNEL_NAMES, CLASS_MAP


def compute_integrated_gradients(model, input_tensor, target_class, n_steps=200, device='cpu'):
    model.to(device)
    model.eval()

    def forward_func(inputs):
        return model(inputs)

    ig = IntegratedGradients(forward_func)

    attributions, delta = ig.attribute(
        input_tensor,
        target=target_class,
        n_steps=n_steps,
        return_convergence_delta=True,
        baselines=torch.zeros_like(input_tensor)
    )

    return attributions.cpu().detach().numpy()


def compute_channel_importance(attributions):
    channel_importance = np.mean(np.abs(attributions[0]), axis=(1,))
    total = np.sum(channel_importance)
    if total > 0:
        channel_importance = (channel_importance / total) * 100

    importance_dict = {}
    for i, name in enumerate(CHANNEL_NAMES):
        importance_dict[name] = round(float(channel_importance[i]), 2)

    sorted_importance = dict(sorted(importance_dict.items(), key=lambda x: x[1], reverse=True))
    return sorted_importance


def explain_prediction(model, input_tensor, prediction_idx, n_steps=200, device='cpu'):
    attributions = compute_integrated_gradients(
        model, input_tensor, prediction_idx, n_steps=n_steps, device=device
    )
    channel_importance = compute_channel_importance(attributions)

    prediction_name = CLASS_MAP.get(prediction_idx, "Unknown")

    return {
        "prediction": prediction_name,
        "method": "Integrated Gradients",
        "steps": n_steps,
        "channel_importance": channel_importance,
    }