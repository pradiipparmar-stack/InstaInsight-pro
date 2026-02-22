import React from 'react';
import { Modal, View, Text, Button } from 'react-native';

const ImageViewing = ({ visible, onRequestClose }: any) => {
    if (!visible) return null;
    return (
        <Modal visible={visible} transparent={true} onRequestClose={onRequestClose}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' }}>
                <Text style={{ color: 'white' }}>Image Viewing Mock</Text>
                <Button title="Close" onPress={onRequestClose} />
            </View>
        </Modal>
    );
};

export default ImageViewing;
