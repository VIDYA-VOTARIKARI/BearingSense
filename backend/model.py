import torch
import torch.nn as nn


class BearingCNNTransformer(nn.Module):
    def __init__(self, num_channels=7, num_classes=3, seq_len=4096):
        super().__init__()

        # Exact CNN architecture used during training
        self.cnn = nn.Sequential(
            nn.Conv1d(
                num_channels,
                32,
                kernel_size=7,
                stride=2,
                padding=3
            ),
            nn.BatchNorm1d(32),
            nn.ReLU(),

            nn.Conv1d(
                32,
                64,
                kernel_size=5,
                stride=2,
                padding=2
            ),
            nn.BatchNorm1d(64),
            nn.ReLU(),

            nn.Conv1d(
                64,
                128,
                kernel_size=5,
                stride=2,
                padding=2
            ),
            nn.BatchNorm1d(128),
            nn.ReLU()
        )

        # 4096 -> 2048 -> 1024 -> 512
        transformer_seq_len = seq_len // 8

        self.position_embedding = nn.Parameter(
            torch.zeros(1, transformer_seq_len, 128)
        )

        encoder_layer = nn.TransformerEncoderLayer(
            d_model=128,
            nhead=4,
            dim_feedforward=256,
            dropout=0.1,
            batch_first=True,
            norm_first=True
        )

        self.transformer = nn.TransformerEncoder(
            encoder_layer,
            num_layers=2
        )

        self.classifier = nn.Sequential(
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, num_classes)
        )

    def forward(self, x):
        # x: [batch, 7, 4096]

        x = self.cnn(x)

        # [batch, 128, 512]
        x = x.transpose(1, 2)

        # [batch, 512, 128]
        x = x + self.position_embedding

        x = self.transformer(x)

        # Global average pooling
        x = x.mean(dim=1)

        return self.classifier(x)


def load_model(model_path, device="cpu"):
    model = BearingCNNTransformer()

    checkpoint = torch.load(
        model_path,
        map_location=device,
        weights_only=False
    )

    # Training checkpoint format
    if "model_state_dict" in checkpoint:
        state_dict = checkpoint["model_state_dict"]
    else:
        state_dict = checkpoint

    model.load_state_dict(state_dict)

    model.to(device)
    model.eval()

    return model